from datetime import datetime, timezone
from difflib import SequenceMatcher
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.models.store import conversation_store, document_store
from app.schemas.models import ChatMessage, ChatRequest, Conversation, SourceReference
from app.services.ollama_service import generate_answer

router = APIRouter(prefix="/api/chat", tags=["chat"])


def _conversation_group() -> str:
    return "Today"


def _source_for_document(document: dict, question: str) -> list[dict]:
    chunks = document.get("_chunks", [])
    if not chunks:
        return []
    ranked = sorted(
        chunks,
        key=lambda chunk: SequenceMatcher(None, question.lower(), chunk.lower()).ratio(),
        reverse=True,
    )
    selected = ranked[:3]
    return [
        {
            "document": document["name"],
            "page": 1 + (document.get("_chunks", []).index(chunk) // 20),
            "snippet": chunk[:500],
        }
        for chunk in selected
    ]


@router.post("/ask", response_model=ChatMessage)
async def ask(request: ChatRequest) -> ChatMessage:
    document_ids = request.documentIds or (
        [request.documentId] if request.documentId else []
    )
    documents = [
        document
        for document_id in document_ids
        if (document := document_store.get(document_id)) is not None
    ]
    sources: list[dict] = []
    for document in documents:
        sources.extend(_source_for_document(document, request.question))

    context = "\n\n".join(source["snippet"] for source in sources)
    if documents:
        document_names = ", ".join(document["name"] for document in documents)
        prompt = (
            "Answer the user's question using only the provided document context. "
            "If the context does not contain enough information, say that clearly.\n\n"
            f"Documents: {document_names}\n\nContext:\n{context}\n\n"
            f"Question: {request.question}"
        )
    else:
        prompt = f"Answer the user's question.\n\nQuestion: {request.question}"

    try:
        answer = await generate_answer(prompt)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    answer_id = str(uuid4())
    timestamp = datetime.now().strftime("%I:%M %p")
    created_at = datetime.now(timezone.utc).isoformat()
    conversation_id = str(uuid4())
    conversation_store.add(
        {
            "id": conversation_id,
            "title": request.question[:80],
            "documentName": ", ".join(document["name"] for document in documents) if documents else "General",
            "updatedAt": timestamp,
            "group": _conversation_group(),
            "createdAt": created_at,
        }
    )

    return ChatMessage(
        id=f"answer-{answer_id}",
        role="assistant",
        content=answer,
        timestamp=timestamp,
        sources=[SourceReference(**source) for source in sources],
    )


@router.get("/history", response_model=list[Conversation])
async def history() -> list[dict]:
    return conversation_store.list()


@router.delete("/history/{conversation_id}", status_code=204)
async def delete_conversation(conversation_id: str) -> None:
    if not conversation_store.remove(conversation_id):
        raise HTTPException(status_code=404, detail="Conversation not found.")


@router.delete("/history", status_code=204)
async def clear_conversations() -> None:
    conversation_store.clear()
