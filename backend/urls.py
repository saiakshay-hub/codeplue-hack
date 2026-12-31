from django.urls import path
from . import views

urlpatterns = [
    path("", views.IndexView.as_view(), name="index"),
    path("api/agent/", views.Agent.as_view(), name="agent"),
]