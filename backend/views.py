from django.shortcuts import render
from django.template import response
from django.http import JsonResponse
from django.views import View
from langchain_chroma import Chroma
import os
import json
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from openai import OpenAI
# Create your views here.

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.abspath(__file__))
)

CORPUS_DIR = os.path.join(BASE_DIR, "corpus_data")
CHROMA_DIR = os.path.join(BASE_DIR, "chroma_db")

client = OpenAI(
    base_url="https://api.numes.ai/api/v1",
    api_key=os.environ["sk-numes-v1-ad055c18d250b9dc020a97d0784165d77d5f9ae296824aa4540ef8b72d5400b1"]
)

MODEL_NAME = "deepseek/deepseek-v4.1-flash:free"

class IndexView(View):
    def get(self, request):
        return render(request, 'index.html', {'title': 'AI Analytics'})

class RagPipeline(View):
    def get_all_docs(self,request):
        loader = PyPDFDirectoryLoader("corpus_data/",recursive=True) 
        docs = loader.load()
        print("total pages:",len(docs))
        for doc in docs:
            src_path = doc.metadata.get("source","")
            category = os.path.basename(os.path.dirname(src_path))
            doc.metadata["category"] = category
        splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap = 200)
        chunks = splitter.split_documents(docs) 
        print("total chunks:",len(chunks))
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
        print(relevant_docs)
        return relevant_docs

    def generate(self,prompt):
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

class Agent(View):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.rag = RagPipeline()

    def post(self, request):

        try:
            # 1. Receive frontend input
            data = json.loads(request.body)

            project_info = data.get("project_info", "")
            answers = data.get("answers", {})

            if not project_info:
                return JsonResponse({
                    "status": "error",
                    "message": "Project information is required."
                }, status=400)

            # 2. Retrieve relevant documents
            docs = self.rag.retrieval(
                query=project_info,
                k=4
            )

            context = "\n\n".join(
                doc.page_content for doc in docs
            )

            # 3. Prepare prompt
            prompt = f"""
            You are an AI product and software analytics agent.

            PROJECT INFORMATION:
            {project_info}

            PREVIOUS ANSWERS:
            {answers}

            REFERENCE KNOWLEDGE:
            {context}

            Analyze the project.

            If essential information is missing:
            - Return status needs_information.
            - Generate up to 5 useful follow-up questions.

            If sufficient information is available:
            - Return status analysis_completed.
            - Provide a detailed project analysis.

            Use general knowledge and reasoning too.
            Do not restrict yourself to the reference documents.
            Do not invent facts.

            Return valid JSON with these fields:

            {{
                "status": "needs_information or analysis_completed",
                "message": "Your response",
                "questions": [],
                "analysis": null
            }}
            """

            # 4. Call DeepSeek
            result = self.rag.generate(prompt)

            # 5. Parse model response
            result = result.strip()

            if result.startswith("```"):
                result = result.split("\n", 1)[1]
                result = result.rsplit("```", 1)[0].strip()

            response_data = json.loads(result)

            return JsonResponse(response_data)

        except json.JSONDecodeError:
            return JsonResponse({
                "status": "error",
                "message": "Invalid JSON input or model response."
            }, status=400)

        except Exception as e:
            return JsonResponse({
                "status": "error",
                "message": str(e)
            }, status=500)
