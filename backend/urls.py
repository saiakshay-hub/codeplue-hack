from django.urls import path
from . import views

urlpatterns = [
    path("api/agent/", views.Agent.as_view(), name="agent"),
]