import logging
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException

from app.core.config import settings
from app.models.store import conversation_store
from app.schemas.models import ChatMessage, ChatRequest, Conversation, SourceReference
from app.services.document_store import document_store
from app.services.ollama_service import embed_texts, generate_answer
from app.services.vector_store import vector_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/chat", tags=["chat"])
DOCUMENT_SYSTEM_PROMPT = """You are DocuMind AI, an intelligent document analysis assistant.

Your primary responsibility is to answer questions using the provided document context.

STRICT RULES:

1. Answer questions using ONLY the supplied document context.
2. Never invent information, facts, names, dates, statistics or explanations.
3. Do not use your general knowledge to fill gaps in the document.
4. If the answer is not available in the uploaded document, respond:
'I couldn't find this information in the uploaded document. Please ask something related to the document content.'

1. If multiple documents are selected, clearly distinguish which document supports the answer.
2. Keep answers relevant, accurate and easy to understand.
3. When possible, mention the page number or source section.
4. If retrieved context is irrelevant to the question, do not generate a guessed answer.
Remember: Document accuracy is more important than generating an answer."""
DOCUMENT_FALLBACK = (
    "I couldn't find this information in the uploaded document. "
    "Please ask something related to the document content."
)


def _conversation_group() -> str:
    return "Today"


def _record_conversation(question: str, documents: list[dict]) -> None:
    timestamp = datetime.now().strftime("%I:%M %p")
    conversation_store.add(
        {
            "id": str(uuid4()),
            "title": question[:80],
            "documentName": ", ".join(document["name"] for document in documents) if documents else "General",
            "updatedAt": timestamp,
            "group": _conversation_group(),
            "createdAt": datetime.now(timezone.utc).isoformat(),
        }
    )


@router.post("/ask", response_model=ChatMessage)
async def ask(request: ChatRequest) -> ChatMessage:
    document_ids = list(dict.fromkeys(
        request.documentIds or ([request.documentId] if request.documentId else [])
    ))
    mode = request.mode or ("document" if document_ids else "general")
    documents: list[dict] = []
    sources: list[SourceReference] = []

    if mode == "document":
        if not document_ids:
            answer = DOCUMENT_FALLBACK
        else:
            documents = [document_store.get(document_id) for document_id in document_ids]
            if any(document is None for document in documents):
                raise HTTPException(status_code=404, detail="One or more selected documents were not found.")
            selected_documents = [document for document in documents if document is not None]
            try:
                question_embedding = (await embed_texts([request.question]))[0]
                retrieved = vector_store.search(question_embedding, document_ids, limit=5)
            except RuntimeError as exc:
                logger.warning("Document retrieval failed: %s", exc)
                raise HTTPException(status_code=503, detail=str(exc)) from exc
            except Exception as exc:
                logger.exception("Document retrieval failed for selected ids %s", document_ids)
                raise HTTPException(
                    status_code=503,
                    detail="Could not search document embeddings. Check the backend logs for details.",
                ) from exc

            relevant = [
                chunk for chunk in retrieved
                if chunk["distance"] <= settings.rag_relevance_threshold
            ]
            logger.info(
                "Vector search returned %d chunks; %d met threshold %.2f across %d selected documents",
                len(retrieved),
                len(relevant),
                settings.rag_relevance_threshold,
                len(selected_documents),
            )
            if not relevant:
                answer = DOCUMENT_FALLBACK
            else:
                context_parts: list[str] = []
                for chunk in relevant:
                    metadata = chunk["metadata"]
                    document_name = metadata["document_name"]
                    page = metadata.get("page")
                    sources.append(
                        SourceReference(
                            document=document_name,
                            page=page,
                            snippet=chunk["text"][:500],
                        )
                    )
                    source_label = f"Document: {document_name}"
                    if page is not None:
                        source_label += f", page {page}"
                    context_parts.append(f"[{source_label}]\n{chunk['text']}")

                context = "\n\n".join(context_parts)
                prompt = (
                    "Use the supplied context to answer the question.\n\n"
                    f"Document context:\n{context}\n\n"
                    f"Question: {request.question}"
                )
                try:
                    answer = await generate_answer(prompt, system=DOCUMENT_SYSTEM_PROMPT)
                except RuntimeError as exc:
                    raise HTTPException(status_code=503, detail=str(exc)) from exc
    else:
        prompt = f"Answer the user's question.\n\nQuestion: {request.question}"
        try:
            answer = await generate_answer(prompt)
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc

    _record_conversation(request.question, documents)
    return ChatMessage(
        id=f"answer-{uuid4()}",
        role="assistant",
        content=answer,
        timestamp=datetime.now().strftime("%I:%M %p"),
        sources=sources,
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
