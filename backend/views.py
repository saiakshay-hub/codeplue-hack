from django.shortcuts import render
from django.views import View
from langchain_community.document_loaders.pdf import PyPDFLoader
import os
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
# Create your views here.


class IndexView(View):
    def get(self, request):
        return render(request, 'index.html', {'title': 'AI Analytics'})

class RagPipeline(View):
    def get_all_docs(self,request):
        loader = PyPDFDirectoryLoader("corpus_data/") 
        docs = loader.load()
        for doc in docs:
            src_path = doc.metadata.get("source","")
            category = os.path.basename(os.path.dirname(src_path))
            doc.metadata["category"] = category
        splitter = RecursiveCharacterTextSplitter(chunk_size=1000,chunk_overlap = 200)
        chunks = splitter.split_documents(docs) 
        print(chunks)
    def retrival(self, request):
        pass
    def generate(self, request):
        pass
class Agent(View):
    def get(self, request):
        pass