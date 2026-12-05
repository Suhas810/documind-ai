from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"
    service: str = "DocuMind AI"


class OllamaHealthResponse(BaseModel):
    status: Literal["connected", "unavailable", "model_missing"]
    ollama_url: str
    model: str
    model_available: bool
    available_models: list[str]
    detail: str | None = None
