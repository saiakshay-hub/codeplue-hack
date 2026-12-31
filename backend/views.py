from django.shortcuts import render
from django.views import View
from langchain_community.document_loaders.pdf import PyPDFLoader
# Create your views here.


class IndexView(View):
    def get(self, request):
        return render(request, 'index.html', {'title': 'AI Analytics'})

class RagPipeline(View):
    def retrival(self, request):
        pass
    def generate(self, request):
        pass
class Agent(View):
    def get(self, request):
        pass