from django.shortcuts import render
from django.views import View
from langchain_chroma import Chroma
import os
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
# Create your views here.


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
            embedding = embeddings,
            collection_name="rag_collection",
            persist_directory="./chroma_db"
        )
        return vector_store
    
    def retrieval(self, query, category=None, k=4):
        # 1. Connect to the existing Chroma database on disk
        vector_store = Chroma(
            collection_name="rag_collection",
            embedding_function=self.get_embeddings(),
            persist_directory="./chroma_db"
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

    def generate(self, request):
        pass
class Agent(View):
    def get(self, request):
        pass
    