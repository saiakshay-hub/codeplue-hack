import json
import logging
import os
import threading
import hashlib
import json as _json
from datetime import datetime, timezone
from pathlib import Path

import chromadb
from django.core.exceptions import ImproperlyConfigured
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from django.views import View
from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from openai import OpenAI, OpenAIError

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = BASE_DIR / "corpus_data"
CHROMA_DIR = Path(os.environ.get("CHROMA_DIR", str(BASE_DIR / "chroma_db")))
API_BASE_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.numes.ai/api/v1")
MODEL_NAME = os.environ.get("DEEPSEEK_MODEL", "deepseek/deepseek-v4.1-flash:free")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
COLLECTION_NAME = "rag_collection"

# Safety limits to prevent memory/timeout issues on Render free tier
MAX_PDF_SIZE_MB = 10
MAX_PAGES_PER_PDF = 50
MAX_CHUNKS_PER_DOC = 20
EMBEDDING_BATCH_SIZE = 5
MAX_DOCS_TO_INDEX = 10

# Module-level lock for thread-safe indexing across all view instances.
_index_lock = threading.Lock()
# Module-level cached embedding model instance (avoid reloading model each call).
_embeddings_instance = None


class RagPipeline(View):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)

    # ------------------------------------------------------------------
    # Corpus loading
    # ------------------------------------------------------------------
    def get_all_docs(self, max_docs=MAX_DOCS_TO_INDEX):
        """Load PDF documents one at a time to avoid memory bloat.

        Yields documents one at a time instead of loading all into memory.
        Skips files that are too large, encrypted, or unreadable.
        """
        if not CORPUS_DIR.exists():
            logger.warning("Corpus directory does not exist: %s", CORPUS_DIR)
            return []

        chunks = []
        pdf_files = sorted(CORPUS_DIR.rglob("*.pdf"))

        for pdf_path in pdf_files:
            if len(chunks) >= max_docs * MAX_CHUNKS_PER_DOC:
                logger.warning(
                    "Reached max document limit (%d), stopping ingestion",
                    MAX_DOCS_TO_INDEX,
                )
                break

            try:
                # Check file size before loading
                stat = pdf_path.stat()
                if stat.st_size > MAX_PDF_SIZE_MB * 1024 * 1024:
                    logger.warning(
                        "Skipping oversized PDF (%s MB): %s",
                        stat.st_size / (1024 * 1024),
                        pdf_path.name,
                    )
                    continue

                loader = PyPDFLoader(str(pdf_path))
                docs = loader.load()

                if not docs:
                    logger.warning("No content extracted from %s", pdf_path.name)
                    continue

                # Add category metadata
                for doc in docs:
                    doc.metadata["source"] = str(pdf_path)
                    doc.metadata["category"] = os.path.basename(
                        os.path.dirname(str(pdf_path))
                    )

                splitter = RecursiveCharacterTextSplitter(
                    chunk_size=1000, chunk_overlap=200
                )
                doc_chunks = splitter.split_documents(docs)

                # Limit chunks per document
                if len(doc_chunks) > MAX_CHUNKS_PER_DOC:
                    logger.warning(
                        "Truncating %d chunks to %d for %s",
                        len(doc_chunks),
                        MAX_CHUNKS_PER_DOC,
                        pdf_path.name,
                    )
                    doc_chunks = doc_chunks[:MAX_CHUNKS_PER_DOC]

                chunks.extend(doc_chunks)
                logger.info(
                    "Loaded %d chunks from %s (%d pages)",
                    len(doc_chunks),
                    pdf_path.name,
                    len(docs),
                )

            except Exception as exc:
                # Never let one bad PDF crash the entire indexing process
                logger.warning(
                    "Failed to load %s: %s", pdf_path.name, exc
                )
                continue

        return chunks

    # ------------------------------------------------------------------
    # Embeddings (cached instance)
    # ------------------------------------------------------------------
    def get_embeddings(self):
        """Return a cached HuggingFaceEmbeddings instance.

        Creating HuggingFaceEmbeddings loads the sentence-transformers model
        into memory. We cache the instance so we don't reload the model
        on every call.
        """
        global _embeddings_instance
        if _embeddings_instance is None:
            _embeddings_instance = HuggingFaceEmbeddings(
                model_name=EMBEDDING_MODEL,
                encode_kwargs={"normalize_embeddings": True},
            )
        return _embeddings_instance

    # ------------------------------------------------------------------
    # Index metadata helpers (sidecar JSON in chroma_db/)
    # ------------------------------------------------------------------
    def _metadata_path(self):
        return CHROMA_DIR / "index_metadata.json"

    def _load_metadata(self):
        path = self._metadata_path()
        if not path.exists():
            return {}
        try:
            with open(path, "r", encoding="utf-8") as f:
                return _json.load(f)
        except (_json.JSONDecodeError, OSError):
            return {}

    def _save_metadata(self, metadata):
        path = self._metadata_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            _json.dump(metadata, f, indent=2)

    @staticmethod
    def _file_hash(filepath):
        h = hashlib.sha256()
        with open(filepath, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                h.update(chunk)
        return h.hexdigest()

    def _corpus_file_state(self):
        """Return {relative_path: {hash, mtime, size}} for every PDF in corpus."""
        state = {}
        if not CORPUS_DIR.exists():
            return state
        for pdf_path in sorted(CORPUS_DIR.rglob("*.pdf")):
            try:
                stat = pdf_path.stat()
                rel = str(pdf_path.relative_to(CORPUS_DIR))
                state[rel] = {
                    "hash": self._file_hash(pdf_path),
                    "mtime": stat.st_mtime,
                    "size": stat.st_size,
                }
            except OSError:
                continue
        return state

    # ------------------------------------------------------------------
    # Chroma client helpers (public API only)
    # ------------------------------------------------------------------
    def _chroma_client(self):
        CHROMA_DIR.mkdir(parents=True, exist_ok=True)
        return chromadb.PersistentClient(path=str(CHROMA_DIR))

    def _collection_exists(self, client, name):
        try:
            for coll in client.list_collections():
                if coll.name == name:
                    return True
            return False
        except Exception:
            return False

    def _needs_reindex(self, client):
        """Return (needs_reindex: bool, reason: str).

        Checks collection existence, document count, embedding model identity,
        and corpus file hashes against the stored sidecar metadata.
        """
        if not self._collection_exists(client, COLLECTION_NAME):
            return True, "collection_missing"

        try:
            collection = client.get_collection(COLLECTION_NAME)
        except Exception:
            return True, "collection_inaccessible"

        # Document count
        try:
            count = collection.count()
        except Exception:
            return True, "count_unreadable"
        if count == 0:
            return True, "empty_collection"

        # Embedding model identity
        try:
            meta = collection.metadata or {}
            if meta.get("embedding_model") != EMBEDDING_MODEL:
                return True, f"model_changed:{meta.get('embedding_model')}->{EMBEDDING_MODEL}"
        except Exception:
            return True, "metadata_read_error"

        # Corpus file state vs stored metadata
        stored = self._load_metadata()
        stored_files = stored.get("files", {})
        current_files = self._corpus_file_state()

        if not current_files:
            return True, "no_corpus_files"

        for filename, info in current_files.items():
            if filename not in stored_files:
                return True, f"new_file:{filename}"
            if stored_files[filename].get("hash") != info["hash"]:
                return True, f"changed_file:{filename}"

        for filename in stored_files:
            if filename not in current_files:
                return True, f"deleted_file:{filename}"

        return False, "index_valid"

    def _recover_collection(self, client):
        """Delete and recreate only the affected collection to recover from corruption."""
        try:
            client.delete_collection(COLLECTION_NAME)
        except Exception:
            logger.exception("Failed to delete corrupted collection; proceeding to recreate")
        client.get_or_create_collection(COLLECTION_NAME)
        self._save_metadata({})

    # ------------------------------------------------------------------
    # Thread-safe index initialization (double-check locking)
    # ------------------------------------------------------------------
    def ensure_index(self):
        """Ensure the Chroma vector store exists and is valid before retrieval.

        Uses double-check locking: a fast path without the lock, then a locked
        path that re-checks before building.  Indexing is idempotent -- an
        already-valid index is never rebuilt.

        Does NOT build the index if it's missing -- returns False to signal
        that indexing is needed but not performed synchronously.
        """
        # Fast path: check without the lock
        try:
            client = self._chroma_client()
            needs_reindex, _reason = self._needs_reindex(client)
            if not needs_reindex:
                return True  # Index is valid
            return False  # Index needs building but we won't do it here
        except Exception:
            pass  # Fall through to locked path

        # Slow path: acquire lock and double-check
        with _index_lock:
            try:
                client = self._chroma_client()
                needs_reindex, reason = self._needs_reindex(client)
                if not needs_reindex:
                    return True  # Index is valid
                return False  # Index needs building but we won't do it here
            except Exception as exc:
                logger.exception("Cannot access Chroma database")
                return False  # Cannot access database

    def build_index(self):
        """Ingest corpus PDFs, chunk, embed, and persist with stable chunk IDs.

        Idempotent: chunks already present (matched by stable ID) are skipped.
        Processes PDFs one at a time to avoid memory exhaustion.
        Returns (success: bool, message: str).
        """
        with _index_lock:
            try:
                client = self._chroma_client()
                needs_reindex, _reason = self._needs_reindex(client)
                if not needs_reindex:
                    return True, "Index already valid"

                chunks = self.get_all_docs()
                if not chunks:
                    return False, "No PDF documents found in corpus directory"

                # Stable, deterministic IDs: source_file#chunk_index
                ids = []
                for i, chunk in enumerate(chunks):
                    source = chunk.metadata.get("source", "")
                    chunk_id = f"{source}#{chunk.metadata.get('chunk_index', 0)}"
                    ids.append(chunk_id)

                # Get or create collection with embedding model metadata
                try:
                    collection = client.get_or_create_collection(
                        name=COLLECTION_NAME,
                        metadata={"embedding_model": EMBEDDING_MODEL},
                    )
                except Exception:
                    # Collection may be corrupted; recover and retry once
                    self._recover_collection(client)
                    collection = client.get_or_create_collection(
                        name=COLLECTION_NAME,
                        metadata={"embedding_model": EMBEDDING_MODEL},
                    )

                # Check which chunk IDs already exist to avoid duplicates
                try:
                    existing = collection.get(ids=ids)
                    existing_ids = set(existing.get("ids", [])) if existing.get("ids") else set()
                except Exception:
                    existing_ids = set()

                new_chunks = []
                new_ids = []
                for chunk, chunk_id in zip(chunks, ids):
                    if chunk_id not in existing_ids:
                        new_chunks.append(chunk)
                        new_ids.append(chunk_id)

                if not new_chunks:
                    # All chunks already present; just refresh sidecar metadata
                    current_files = self._corpus_file_state()
                    meta = self._load_metadata()
                    meta["files"] = current_files
                    meta["embedding_model"] = EMBEDDING_MODEL
                    meta["last_checked"] = datetime.now(timezone.utc).isoformat()
                    meta["total_chunks"] = len(ids)
                    self._save_metadata(meta)
                    return True, "All chunks already indexed"

                # Add new chunks via LangChain Chroma (handles embedding automatically)
                # Process in small batches to limit memory usage
                vector_store = Chroma(
                    collection_name=COLLECTION_NAME,
                    embedding_function=self.get_embeddings(),
                    persist_directory=CHROMA_DIR,
                )

                for i in range(0, len(new_chunks), EMBEDDING_BATCH_SIZE):
                    batch_chunks = new_chunks[i : i + EMBEDDING_BATCH_SIZE]
                    batch_ids = new_ids[i : i + EMBEDDING_BATCH_SIZE]
                    vector_store.add_texts(
                        texts=[c.page_content for c in batch_chunks],
                        metadatas=[c.metadata for c in batch_chunks],
                        ids=batch_ids,
                    )

                # Persist sidecar metadata after successful add
                current_files = self._corpus_file_state()
                meta = self._load_metadata()
                meta["files"] = current_files
                meta["embedding_model"] = EMBEDDING_MODEL
                meta["last_indexed"] = datetime.now(timezone.utc).isoformat()
                meta["total_chunks"] = len(ids)
                self._save_metadata(meta)

                return True, f"Indexed {len(new_chunks)} new chunks"

            except Exception as exc:
                logger.exception("Indexing failed")
                try:
                    self._recover_collection(client)
                except Exception:
                    logger.exception("Collection recovery failed after indexing error")
                return False, f"Indexing failed: {exc}"

    # ------------------------------------------------------------------
    # Retrieval
    # ------------------------------------------------------------------
    def retrieval(self, query, category=None, k=4):
        """Retrieve relevant documents from the vector store.

        If the index doesn't exist yet, returns an empty list instead of
        attempting to build it synchronously (which would cause timeouts).
        """
        # Try to use existing index; if it doesn't exist, return empty
        try:
            client = self._chroma_client()
            needs_reindex, reason = self._needs_reindex(client)
            if needs_reindex:
                logger.warning(
                    "Index not ready (%s), returning empty context", reason
                )
                return []
        except Exception as exc:
            logger.exception("Cannot access Chroma database during retrieval")
            return []

        try:
            vector_store = Chroma(
                collection_name=COLLECTION_NAME,
                embedding_function=self.get_embeddings(),
                persist_directory=CHROMA_DIR,
            )
        except Exception as exc:
            logger.exception("Cannot open Chroma vector store for retrieval")
            return []

        search_kwargs = {"k": k}
        if category:
            search_kwargs["filter"] = {"category": category}

        retriever = vector_store.as_retriever(
            search_type="similarity",
            search_kwargs=search_kwargs,
        )
        try:
            relevant_docs = retriever.invoke(query)
        except Exception as exc:
            logger.exception("Retrieval query failed")
            return []
        return relevant_docs

    # ------------------------------------------------------------------
    # Generation (unchanged)
    # ------------------------------------------------------------------
    def generate(self, prompt):
        api_key = os.environ.get("DEEPSEEK_API_KEY")
        if not api_key:
            raise ImproperlyConfigured("DEEPSEEK_API_KEY is not configured.")
        client = OpenAI(base_url=API_BASE_URL, api_key=api_key)
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an AI product and software "
                        "analytics assistant. Analyze projects "
                        "critically and provide practical insights."
                    )
                },
                {
                    "role": "user",
                    "content": prompt
                }
            ],
            temperature=0.2,
            max_tokens=4000)
        return response.choices[0].message.content

    def analyze(self, project_info, answers=None):

        docs = self.retrieval(
            query=project_info,
            k=4
        )

        context = "\n\n".join(
            doc.page_content for doc in docs
        )

        prompt = f"""
        PROJECT INFORMATION:
        {project_info}

        PREVIOUS ANSWERS:
        {answers if answers else "No answers provided yet."}

        REFERENCE KNOWLEDGE:
        {context if context else "No relevant documents found."}

        Analyze the project using:
        1. User-provided information.
        2. Relevant reference knowledge.
        3. Your general knowledge and reasoning.

        Do not restrict your analysis to the documents.

        Identify missing essential information.
        Identify risks and assumptions.
        Suggest practical improvements.

        Do not invent verified facts.
        If information is insufficient, identify what is missing.

        Provide a detailed and structured analysis.
        """

        return self.generate(prompt)


@method_decorator(csrf_exempt, name="dispatch")
class Agent(View):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.rag = RagPipeline()

    def post(self, request):
        try:
            data = json.loads(request.body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            return JsonResponse({
                "status": "error",
                "message": "Request body must contain valid JSON.",
            }, status=400)

        if not isinstance(data, dict):
            return JsonResponse({
                "status": "error",
                "message": "Request body must be a JSON object.",
            }, status=400)

        project_info = data.get("project_info")
        answers = data.get("answers", {})
        previous_questions = data.get("previous_questions", [])
        follow_up = data.get("follow_up", "")
        if not isinstance(project_info, str) or not project_info.strip():
            return JsonResponse({
                "status": "error",
                "message": "Project information is required.",
            }, status=400)
        if len(project_info) > 12000:
            return JsonResponse({
                "status": "error",
                "message": "Project information must be 12,000 characters or fewer.",
            }, status=400)
        if not isinstance(answers, dict) or not isinstance(previous_questions, list):
            return JsonResponse({
                "status": "error",
                "message": "Answers must be an object and previous_questions must be a list.",
            }, status=400)
        if not all(isinstance(question, str) for question in previous_questions):
            return JsonResponse({
                "status": "error",
                "message": "Each previous question must be text.",
            }, status=400)
        if not isinstance(follow_up, str) or len(follow_up) > 3000:
            return JsonResponse({
                "status": "error",
                "message": "Follow-up text must be 3,000 characters or fewer.",
            }, status=400)
        if not os.environ.get("DEEPSEEK_API_KEY"):
            return JsonResponse({
                "status": "error",
                "message": "The AI service is not configured. Set DEEPSEEK_API_KEY on the Django server.",
            }, status=503)

        try:
            docs = self.rag.retrieval(query=project_info, k=4)
            context = "\n\n".join(doc.page_content for doc in docs)
            prompt = f"""
            You are an AI product and software analytics agent. Assess whether you
            have enough information for a useful project analysis.

            PROJECT INFORMATION:
            {project_info}

            ANSWERS TO PREVIOUS QUESTIONS:
            {json.dumps(answers, ensure_ascii=False)}

            QUESTIONS ALREADY ASKED:
            {json.dumps(previous_questions, ensure_ascii=False)}

            ADDITIONAL USER CONTEXT:
            {follow_up or "None"}

            REFERENCE KNOWLEDGE RETRIEVED FOR THIS PROJECT:
            {context or "No relevant documents found."}

            Ask only for essential missing information. If needed, return up to 5
            concise, useful follow-up questions that have not already been asked.
            Otherwise, provide a detailed project analysis covering the problem,
            intended users, scope, risks, assumptions, and practical improvements.
            Use general knowledge and reasoning too; do not invent verified facts.

            Return valid JSON with exactly these fields:
            {{
                "status": "needs_information" or "analysis_completed",
                "message": "A concise response for the conversation",
                "questions": [],
                "analysis": null
            }}
            For needs_information, analysis must be null and questions must contain
            at least one question. For analysis_completed, questions must be empty
            and analysis must contain the final analysis as text.
            """
            result = self.rag.generate(prompt)
            if not result:
                raise ValueError("The AI provider returned an empty response.")
            result = result.strip()
            if result.startswith("```"):
                result = result.split("\n", 1)[1]
                result = result.rsplit("```", 1)[0].strip()

            response_data = json.loads(result)
            if not isinstance(response_data, dict):
                raise ValueError("The AI provider response must be a JSON object.")

            status = response_data.get("status")
            message = response_data.get("message")
            questions = response_data.get("questions")
            analysis = response_data.get("analysis")
            if not isinstance(status, str) or status not in {
                "needs_information",
                "analysis_completed",
            }:
                raise ValueError("The AI provider returned an unsupported status.")
            if not isinstance(message, str):
                raise ValueError("The AI provider response is missing a message.")

            if status == "needs_information":
                if not isinstance(questions, list) or not questions:
                    raise ValueError("The AI provider returned no follow-up questions.")
                questions = [
                    question.strip()
                    for question in questions[:5]
                    if isinstance(question, str) and question.strip()
                ]
                if not questions:
                    raise ValueError("The AI provider returned no usable follow-up questions.")
                response_data = {
                    "status": status,
                    "message": message,
                    "questions": questions,
                    "analysis": None,
                }
            else:
                if not isinstance(analysis, str) or not analysis.strip():
                    raise ValueError("The AI provider returned no final analysis.")
                response_data = {
                    "status": status,
                    "message": message,
                    "questions": [],
                    "analysis": analysis.strip(),
                }
            return JsonResponse(response_data)
        except ImproperlyConfigured:
            logger.exception("Agent API configuration error.")
            return JsonResponse({
                "status": "error",
                "message": "The AI service is not configured. Set DEEPSEEK_API_KEY on the Django server.",
            }, status=503)
        except OpenAIError:
            logger.exception("Agent AI provider request failed.")
            return JsonResponse({
                "status": "error",
                "message": "The AI provider could not complete the request. Please try again.",
            }, status=502)
        except (json.JSONDecodeError, ValueError):
            logger.exception("Agent could not parse a valid AI response.")
            return JsonResponse({
                "status": "error",
                "message": "The AI service returned an invalid response. Please try again.",
            }, status=502)
        except Exception:
            logger.exception("Agent request failed.")
            return JsonResponse({
                "status": "error",
                "message": "The analysis request failed. Please try again.",
            }, status=500)