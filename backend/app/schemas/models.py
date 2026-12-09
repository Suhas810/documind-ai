from typing import Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field


class ChatRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    question: str = Field(min_length=1)
    mode: Literal["document", "general"] | None = None
    documentId: str | None = Field(
        default=None,
        validation_alias=AliasChoices("documentId", "document_id"),
    )
    documentIds: list[str] | None = Field(
        default=None,
        validation_alias=AliasChoices("documentIds", "document_ids"),
    )


class SourceReference(BaseModel):
    document: str
    page: int | None = None
    snippet: str


class ChatMessage(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    timestamp: str
    sources: list[SourceReference] | None = None


class Conversation(BaseModel):
    id: str
    title: str
    documentName: str
    updatedAt: str
    group: Literal["Today", "Yesterday", "Previous 7 Days", "Older"]
    createdAt: str | None = None


class Document(BaseModel):
    id: str
    name: str
    format: Literal["PDF", "DOCX", "TXT", "PNG", "JPG", "JPEG", "WEBP"]
    size: str
    uploadedAt: str
    createdAt: str | None = None
    status: Literal["Uploading", "Processing", "Indexed", "Failed"]
    pages: int | None = None
    chunks: int | None = None
