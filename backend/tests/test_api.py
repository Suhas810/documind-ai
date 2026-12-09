import asyncio

import httpx
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import settings
from app.services.ollama_service import check_ollama_status

client = TestClient(app)


def test_health() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_ollama_status_reports_configured_model() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/tags"
        return httpx.Response(
            200,
            json={"models": [{"name": settings.ollama_model}, {"name": "other:latest"}]},
        )

    transport = httpx.MockTransport(handler)
    status = asyncio.run(check_ollama_status(transport=transport))

    assert status.status == "connected"
    assert status.model_available is True
    assert settings.ollama_model in status.available_models


def test_ollama_status_reports_missing_model() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        return httpx.Response(200, json={"models": [{"name": "other:latest"}]})

    transport = httpx.MockTransport(handler)
    status = asyncio.run(check_ollama_status(transport=transport))

    assert status.status == "model_missing"
    assert status.model_available is False
    assert "not installed" in (status.detail or "")


def test_ollama_status_handles_invalid_response() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "GET"
        return httpx.Response(200, text="not-json")

    transport = httpx.MockTransport(handler)
    status = asyncio.run(check_ollama_status(transport=transport))

    assert status.status == "unavailable"
    assert "invalid response" in (status.detail or "")


def test_ollama_health_returns_service_unavailable_when_disconnected(monkeypatch) -> None:
    from app.api.routes import health
    from app.schemas.health import OllamaHealthResponse

    async def unavailable_status() -> OllamaHealthResponse:
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail="Ollama is offline.",
        )

    monkeypatch.setattr(health, "check_ollama_status", unavailable_status)

    response = client.get("/api/health/ollama")

    assert response.status_code == 503
    assert response.json()["status"] == "unavailable"


def test_document_upload_list_and_delete(monkeypatch) -> None:
    from app.api.routes import documents

    async def embeddings(texts: list[str]) -> list[list[float]]:
        return [[1.0, 0.0] for _ in texts]

    monkeypatch.setattr(documents, "embed_texts", embeddings)
    response = client.post(
        "/api/documents/upload",
        files={"files": ("notes.txt", b"DocuMind stores local knowledge.", "text/plain")},
    )

    assert response.status_code == 200
    document = response.json()[0]
    assert document["name"] == "notes.txt"
    assert document["format"] == "TXT"
    assert document["status"] == "Indexed"
    assert document["chunks"] >= 1

    listed = client.get("/api/documents")
    assert listed.status_code == 200
    assert document["id"] in [item["id"] for item in listed.json()]
    status = client.get(f"/api/documents/{document['id']}/status")
    assert status.status_code == 200
    assert status.json()["status"] == "Indexed"

    deleted = client.delete(f"/api/documents/{document['id']}")
    assert deleted.status_code == 204
    from app.services.vector_store import vector_store

    assert vector_store.search([1.0, 0.0], [document["id"]]) == []


def test_chat_history(monkeypatch) -> None:
    from app.api.routes import chat

    async def answer(prompt: str, transport=None) -> str:
        assert "Question: Test question" in prompt
        return "This is the test answer."

    monkeypatch.setattr(chat, "generate_answer", answer)

    response = client.post("/api/chat/ask", json={"question": "Test question"})

    assert response.status_code == 200
    assert response.json()["role"] == "assistant"
    assert response.json()["content"] == "This is the test answer."

    history = client.get("/api/chat/history")
    assert history.status_code == 200
    assert len(history.json()) >= 1
