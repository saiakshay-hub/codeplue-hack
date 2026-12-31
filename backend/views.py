import json
import logging
import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from django.http import JsonResponse
from django.shortcuts import render
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from django.views import View
from langchain_chroma import Chroma
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from openai import OpenAI, OpenAIError

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent
CORPUS_DIR = BASE_DIR / "corpus_data"
CHROMA_DIR = BASE_DIR / "chroma_db"
API_BASE_URL = os.environ.get("DEEPSEEK_BASE_URL", "https://api.numes.ai/api/v1")
MODEL_NAME = os.environ.get("DEEPSEEK_MODEL", "deepseek/deepseek-v4.1-flash:free")

class IndexView(View):
    def get(self, request):
        return render(request, 'index.html', {'title': 'AI Analytics'})

class RagPipeline(View):
    def get_all_docs(self,request):
        loader = PyPDFDirectoryLoader(str(CORPUS_DIR), recursive=True)
        docs = loader.load()
        for doc in docs:
            src_path = doc.metadata.get("source","")
            category = os.path.basename(os.path.dirname(src_path))
            doc.metadata["category"] = category
        splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap = 200)
        chunks = splitter.split_documents(docs) 
        return chunks
    
    def get_embeddings(self):
        return HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2",
            encode_kwargs={"normalize_embeddings": True}
    )

    def embedding(self,chunks):
        embeddings = self.get_embeddings()

        vector_store = Chroma.from_documents(
            documents = chunks,
            embedding = self.get_embeddings(),
            collection_name="rag_collection",
            persist_directory=CHROMA_DIR
        )
        return vector_store
    
    def retrieval(self, query, category=None, k=4):
        # 1. Connect to the existing Chroma database on disk
        vector_store = Chroma(
            collection_name="rag_collection",
            embedding_function=self.get_embeddings(),
            persist_directory=CHROMA_DIR
        )

        # 2. Configure search parameters (filter by folder name if provided)
        search_kwargs = {"k": k}
        if category:
            search_kwargs["filter"] = {"category": category}

        # 3. Create a retriever and fetch the top matching chunks
        retriever = vector_store.as_retriever(
            search_type="similarity",
            search_kwargs=search_kwargs
        )
        relevant_docs = retriever.invoke(query)
        return relevant_docs

    def generate(self,prompt):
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
