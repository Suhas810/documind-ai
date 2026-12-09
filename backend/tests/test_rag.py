from io import BytesIO
import json
import os
import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app.api.routes import chat, documents
from app.api.routes.documents import _chunks
from app.core.config import settings
from app.main import app

client = TestClient(app)
FALLBACK = (
    "I couldn't find this information in the uploaded document. "
    "Please ask something related to the document content."
)


def _set_embeddings(monkeypatch, embed):
    async def fake_embed_texts(texts: list[str]) -> list[list[float]]:
        return [embed(text) for text in texts]

    monkeypatch.setattr(documents, "embed_texts", fake_embed_texts)
    monkeypatch.setattr(chat, "embed_texts", fake_embed_texts)


def _upload(name: str, text: str) -> dict:
    response = client.post(
        "/api/documents/upload",
        files={"files": (name, text.encode(), "text/plain")},
    )
    assert response.status_code == 200, response.text
    return response.json()[0]


def test_document_question_uses_uploaded_context(monkeypatch) -> None:
    source_text = (
        "Artificial intelligence (AI) is the simulation of human intelligence "
        "processes by machines, especially computer systems. These processes "
        "include learning, reasoning, and self-correction."
    )
    _set_embeddings(monkeypatch, lambda _text: [1.0, 0.0])
    document = _upload("artificial-intelligence.txt", source_text)
    generated = {}

    async def generate(prompt: str, transport=None, system=None) -> str:
        generated["prompt"] = prompt
        generated["system"] = system
        return "The document defines AI as the simulation of human intelligence processes by machines."

    monkeypatch.setattr(chat, "generate_answer", generate)
    response = client.post(
        "/api/chat/ask",
        json={
            "question": "What is Artificial Intelligence according to this document?",
            "documentId": document["id"],
            "mode": "document",
        },
    )

    assert response.status_code == 200
    assert "simulation of human intelligence" in response.json()["content"]
    assert source_text in generated["prompt"]
    assert "Answer questions using ONLY the supplied document context." in generated["system"]
    assert response.json()["sources"][0]["document"] == document["name"]


def test_unavailable_information_is_refused_without_generation(monkeypatch) -> None:
    _set_embeddings(
        monkeypatch,
        lambda text: [1.0, 0.0] if "Artificial intelligence" in text else [0.0, 1.0],
    )
    document = _upload("ai.txt", "Artificial intelligence uses machine learning.")
    monkeypatch.setattr(
        chat,
        "generate_answer",
        lambda *args, **kwargs: (_ for _ in ()).throw(AssertionError("generation must not run")),
    )

    response = client.post(
        "/api/chat/ask",
        json={
            "question": "What is the capital of Italy?",
            "documentId": document["id"],
            "mode": "document",
        },
    )

    assert response.status_code == 200
    assert response.json()["content"] == FALLBACK
    assert response.json()["sources"] == []


def test_generic_question_in_document_mode_does_not_use_general_chat(monkeypatch) -> None:
    _set_embeddings(
        monkeypatch,
        lambda text: [1.0, 0.0] if "document topic" in text else [0.0, 1.0],
    )
    document = _upload("topic.txt", "The document topic is local indexing.")
    monkeypatch.setattr(
        chat,
        "generate_answer",
        lambda *args, **kwargs: (_ for _ in ()).throw(AssertionError("generation must not run")),
    )

    response = client.post(
        "/api/chat/ask",
        json={
            "question": "Tell me a fun fact about the ocean.",
            "documentId": document["id"],
            "mode": "document",
        },
    )

    assert response.status_code == 200
    assert response.json()["content"] == FALLBACK


def test_search_does_not_mix_selected_documents(monkeypatch) -> None:
    def embedding(text: str) -> list[float]:
        return [1.0, 0.0] if "moon" in text.lower() else [0.0, 1.0]

    _set_embeddings(monkeypatch, embedding)
    moon_document = _upload("moon.txt", "The Moon orbits Earth every 27.3 days.")
    ocean_document = _upload("ocean.txt", "The Pacific Ocean is the largest ocean on Earth.")
    generation_prompts: list[str] = []

    async def generate(prompt: str, transport=None, system=None) -> str:
        generation_prompts.append(prompt)
        return "The Moon orbits Earth every 27.3 days."

    monkeypatch.setattr(chat, "generate_answer", generate)
    response = client.post(
        "/api/chat/ask",
        json={
            "question": "How long is the Moon's orbit?",
            "documentIds": [moon_document["id"], ocean_document["id"]],
            "mode": "document",
        },
    )

    assert response.status_code == 200
    assert [source["document"] for source in response.json()["sources"]] == [moon_document["name"]]
    assert "Pacific Ocean" not in generation_prompts[0]
    assert "Moon orbits Earth" in generation_prompts[0]


def test_empty_and_scanned_documents_report_extraction_errors(monkeypatch) -> None:
    async def unexpected_embedding(texts: list[str]) -> list[list[float]]:
        raise AssertionError("empty files must not be embedded")

    monkeypatch.setattr(documents, "embed_texts", unexpected_embedding)
    empty = client.post(
        "/api/documents/upload",
        files={"files": ("empty.txt", b"", "text/plain")},
    )
    assert empty.status_code == 422
    assert "No readable text" in empty.json()["detail"]

    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    pdf_data = BytesIO()
    writer.write(pdf_data)
    scanned = client.post(
        "/api/documents/upload",
        files={"files": ("scanned.pdf", pdf_data.getvalue(), "application/pdf")},
    )
    assert scanned.status_code == 422
    assert "OCR is required" in scanned.json()["detail"]
    assert client.get("/api/documents").json() == []


def test_chunking_overlaps_content_and_keeps_page_metadata() -> None:
    words = [f"word{index}" for index in range(1100)]
    chunks = _chunks([(3, " ".join(words))])

    assert len(chunks) == 3
    assert all(chunk["page"] == 3 for chunk in chunks)
    first_words = chunks[0]["text"].split()
    second_words = chunks[1]["text"].split()
    assert first_words[-75:] == second_words[:75]
    assert all(len(chunk["text"].split()) <= 500 for chunk in chunks)


def test_vectors_and_document_metadata_survive_store_reinitialization() -> None:
    environment = os.environ.copy()
    environment["STORAGE_DIR"] = str(settings.storage_dir)
    backend_dir = Path(__file__).resolve().parents[1]
    subprocess.run(
        [
            sys.executable,
            "-c",
            (
                "from app.services.document_store import document_store; "
                "from app.services.vector_store import vector_store; "
                "document_store.add({'id': 'persistent-id', 'name': 'persistent.txt', "
                "'format': 'TXT', 'size': '30 B', 'uploadedAt': 'Just now', "
                "'createdAt': '2026-01-01T00:00:00+00:00', 'status': 'Indexed', "
                "'chunks': 1}); "
                "vector_store.add_chunks('persistent-id', 'persistent.txt', "
                "[{'text': 'Persistent semantic content.', 'page': None}], [[1.0, 0.0]])"
            ),
        ],
        check=True,
        cwd=backend_dir,
        env=environment,
        capture_output=True,
        text=True,
    )
    reopened = subprocess.run(
        [
            sys.executable,
            "-c",
            (
                "import json; "
                "from app.services.document_store import document_store; "
                "from app.services.vector_store import vector_store; "
                "print(json.dumps({'document': document_store.get('persistent-id'), "
                "'chunks': vector_store.search([1.0, 0.0], ['persistent-id'])}))"
            ),
        ],
        check=True,
        cwd=backend_dir,
        env=environment,
        capture_output=True,
        text=True,
    )
    result = json.loads(reopened.stdout)

    assert result["chunks"][0]["text"] == "Persistent semantic content."
    assert result["document"]["name"] == "persistent.txt"
    assert settings.storage_dir.joinpath("chroma_db").exists()


def test_multiple_questions_retrieve_consistent_document_context(monkeypatch) -> None:
    source_text = "The internal service stores document vectors in a persistent index."
    _set_embeddings(monkeypatch, lambda _text: [1.0, 0.0])
    document = _upload("storage.txt", source_text)
    prompts: list[str] = []

    async def generate(prompt: str, transport=None, system=None) -> str:
        prompts.append(prompt)
        return "The service stores document vectors in a persistent index."

    monkeypatch.setattr(chat, "generate_answer", generate)
    answers = [
        client.post(
            "/api/chat/ask",
            json={
                "question": question,
                "documentId": document["id"],
                "mode": "document",
            },
        )
        for question in ("What does the service store?", "Where are vectors stored?")
    ]

    assert all(answer.status_code == 200 for answer in answers)
    assert answers[0].json()["content"] == answers[1].json()["content"]
    assert all(source_text in prompt for prompt in prompts)
