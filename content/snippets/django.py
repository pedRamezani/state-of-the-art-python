"""Answer a request with a one-file Django site."""

import django
from django.conf import settings
from django.http import HttpRequest, JsonResponse
from django.test import Client
from django.urls import path

settings.configure(
    ROOT_URLCONF=__name__, ALLOWED_HOSTS=["testserver"]
)
django.setup()


def greet(request: HttpRequest, name: str) -> JsonResponse:
    """Greet a visitor by name."""
    return JsonResponse({"message": f"Hello, {name}!"})


urlpatterns = [path("greet/<str:name>/", greet)]

response = Client().get("/greet/Ada/")
print(response.status_code, response.json())
