import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.config import settings
from app.schemas.models import Document
from app.services.document_store import document_store
from app.services.ollama_service import embed_texts
from app.services.vector_store import vector_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/documents", tags=["documents"])


def _format_name(filename: str) -> str | None:
    suffix = Path(filename).suffix.lower()
    return {
        ".pdf": "PDF",
        ".docx": "DOCX",
        ".txt": "TXT",
        ".png": "PNG",
        ".jpg": "JPG",
        ".jpeg": "JPEG",
        ".webp": "WEBP",
    }.get(suffix)


def _size_label(size: int) -> str:
    if size < 1024:
        return f"{size} B"
    if size < 1024 * 1024:
        return f"{size / 1024:.1f} KB"
    return f"{size / (1024 * 1024):.1f} MB"


def _extract_pages(path: Path, extension: str) -> tuple[list[tuple[int | None, str]], int | None]:
    if extension == ".pdf":
        try:
            from pypdf import PdfReader

            reader = PdfReader(str(path))
            pages = [(index + 1, page.extract_text() or "") for index, page in enumerate(reader.pages)]
            return pages, len(reader.pages)
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Could not read PDF: {exc}") from exc

    if extension == ".docx":
        try:
            from docx import Document as DocxDocument

            doc = DocxDocument(str(path))
            text = "\n".join(paragraph.text for paragraph in doc.paragraphs)
            return [(None, text)], None
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Could not read DOCX: {exc}") from exc

    if extension in {".png", ".jpg", ".jpeg", ".webp"}:
        try:
            from PIL import Image
            import pytesseract

            tesseract_path = Path("C:/Program Files/Tesseract-OCR/tesseract.exe")
            if tesseract_path.exists():
                pytesseract.pytesseract.tesseract_cmd = str(tesseract_path)

            with Image.open(path) as image:
                image.load()
                if image.width > 5000 or image.height > 5000:
                    image.thumbnail((5000, 5000), Image.Resampling.LANCZOS)
                text = pytesseract.image_to_string(image)
            return [(None, text)], None
        except Exception as exc:
            raise HTTPException(
                status_code=422,
                detail=f"Could not extract text from image: {exc}",
            ) from exc

    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        text = path.read_text(encoding="latin-1")
    if "\f" in text:
        return [(index + 1, page) for index, page in enumerate(text.split("\f"))], text.count("\f") + 1
    return [(None, text)], None


def _chunks(
    pages: list[tuple[int | None, str]],
    max_words: int = 500,
    overlap_words: int = 75,
) -> list[dict]:
    result: list[dict] = []
    for page, text in pages:
        words = re.findall(r"\S+", text)
        start = 0
        while start < len(words):
            end = min(start + max_words, len(words))
            if end < len(words):
                sentence_ends = [
                    index + 1
                    for index in range(start + max_words // 2, end)
                    if words[index].endswith((".", "!", "?"))
                ]
                if sentence_ends:
                    end = sentence_ends[-1]
            result.append({"text": " ".join(words[start:end]), "page": page})
            if end == len(words):
                break
            start = max(start + 1, end - overlap_words)
    return result


def _has_readable_text(pages: list[tuple[int | None, str]]) -> bool:
    text = "\n".join(page_text for _, page_text in pages)
    if not text.strip() or not any(character.isalnum() for character in text):
        return False
    control_characters = sum(
        ord(character) < 32 and character not in "\n\r\t\f" for character in text
    )
    return control_characters / len(text) <= 0.02


def _remove_upload(path: Path) -> None:
    try:
        path.unlink(missing_ok=True)
    except OSError:
        logger.exception("Could not remove failed upload at %s", path)


@router.get("", response_model=list[Document])
async def list_documents() -> list[dict]:
    return document_store.list()


@router.get("/{document_id}/status", response_model=Document)
async def document_status(document_id: str) -> dict:
    document = document_store.get(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    return document_store.public(document)


@router.post("/upload", response_model=list[Document])
async def upload_documents(files: list[UploadFile] = File(...)) -> list[dict]:
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    uploaded: list[dict] = []

    for file in files:
        filename = Path(file.filename or "document").name
        suffix = Path(filename).suffix.lower()
        file_format = _format_name(filename)
        if file_format is None:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {filename}")

        content = await file.read()
        if len(content) > 25 * 1024 * 1024:
            raise HTTPException(status_code=413, detail=f"File exceeds 25 MB: {filename}")

        document_id = str(uuid4())
        path = settings.upload_dir / f"{document_id}{suffix}"
        path.write_bytes(content)
        vectors_added = False
        try:
            pages, page_count = _extract_pages(path, suffix)
            if not _has_readable_text(pages):
                if suffix == ".pdf":
                    detail = (
                        "No extractable text was found in the PDF. It may be scanned "
                        "and OCR is required before it can be indexed."
                    )
                else:
                    detail = "No readable text was found in the document."
                raise HTTPException(status_code=422, detail=detail)

            chunks = _chunks(pages)
            if not chunks:
                raise HTTPException(status_code=422, detail="No readable text was found in the document.")

            logger.info("Extracted %d chunks from uploaded document %s", len(chunks), filename)
            embeddings: list[list[float]] = []
            chunk_texts = [chunk["text"] for chunk in chunks]
            for start in range(0, len(chunk_texts), 64):
                embeddings.extend(await embed_texts(chunk_texts[start:start + 64]))
            vector_store.add_chunks(document_id, filename, chunks, embeddings)
            vectors_added = True
            document = {
                "id": document_id,
                "name": filename,
                "format": file_format,
                "size": _size_label(len(content)),
                "uploadedAt": "Just now",
                "createdAt": datetime.now(timezone.utc).isoformat(),
                "status": "Indexed",
                "_path": str(path),
                "pages": page_count,
                "chunks": len(chunks),
            }
            document_store.add(document)
            logger.info("Indexed document %s (%s) with semantic embeddings", filename, document_id)
            uploaded.append(document_store.public(document))
        except HTTPException:
            if vectors_added:
                vector_store.delete_document(document_id)
            _remove_upload(path)
            raise
        except (RuntimeError, ValueError) as exc:
            if vectors_added:
                vector_store.delete_document(document_id)
            _remove_upload(path)
            logger.warning("Could not index document %s: %s", filename, exc)
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except Exception as exc:
            if vectors_added:
                vector_store.delete_document(document_id)
            _remove_upload(path)
            logger.exception("Unexpected indexing failure for document %s", filename)
            raise HTTPException(
                status_code=503,
                detail=f"Could not index '{filename}'. Check the backend logs for details.",
            ) from exc

    return uploaded


@router.delete("/{document_id}", status_code=204)
async def delete_document(document_id: str) -> None:
    document = document_store.get(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    try:
        vector_store.delete_document(document_id)
        document_store.remove(document_id)
        path = document.get("_path")
        if path:
            Path(path).unlink(missing_ok=True)
<<<<<<< HEAD
        logger.info("Deleted document %s (%s) and its vectors", document["name"], document_id)
    except OSError as exc:
        logger.exception("Could not fully delete document %s", document_id)
        raise HTTPException(status_code=500, detail="Could not delete the document file.") from exc
=======
        except OSError:
            pass
    document_store.remove(document_id)
>>>>>>> origin/main


@router.delete("", status_code=204)
async def clear_documents() -> None:
<<<<<<< HEAD
    for public_document in document_store.list():
        document = document_store.get(public_document["id"])
        if document is None:
            continue
        vector_store.delete_document(document["id"])
        path = document.get("_path")
        if path:
            try:
                Path(path).unlink(missing_ok=True)
            except OSError as exc:
                logger.exception("Could not remove document file %s", path)
                raise HTTPException(status_code=500, detail="Could not delete a document file.") from exc
        document_store.remove(document["id"])
=======
    documents = document_store.list()
    for document in documents:
        stored = document_store.get(document["id"])
        path = stored.get("_path") if stored else None
        if path:
            try:
                Path(path).unlink(missing_ok=True)
            except OSError:
                pass
    document_store.clear()
>>>>>>> origin/main
