from pathlib import Path
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.config import settings
from app.models.store import document_store
from app.schemas.models import Document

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


def _extract_text(path: Path, extension: str) -> tuple[str, int | None]:
    if extension == ".pdf":
        try:
            from pypdf import PdfReader

            reader = PdfReader(str(path))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            return text, len(reader.pages)
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Could not read PDF: {exc}") from exc

    if extension == ".docx":
        try:
            from docx import Document as DocxDocument

            doc = DocxDocument(str(path))
            text = "\n".join(paragraph.text for paragraph in doc.paragraphs)
            return text, None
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
            if not text.strip():
                raise HTTPException(
                    status_code=422,
                    detail="No readable text was found in the image.",
                )
            return text, None
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=422,
                detail=f"Could not extract text from image: {exc}",
            ) from exc

    try:
        return path.read_text(encoding="utf-8"), None
    except UnicodeDecodeError:
        return path.read_text(encoding="latin-1"), None


def _chunks(text: str, chunk_size: int = 1000) -> list[str]:
    normalized = " ".join(text.split())
    if not normalized:
        return []
    return [normalized[index:index + chunk_size] for index in range(0, len(normalized), chunk_size)]


@router.get("", response_model=list[Document])
async def list_documents() -> list[dict]:
    return document_store.list()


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
        text, pages = _extract_text(path, suffix)
        chunks = _chunks(text)

        document = {
            "id": document_id,
            "name": filename,
            "format": file_format,
            "size": _size_label(len(content)),
            "uploadedAt": "Just now",
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "status": "Indexed",
            "_path": str(path),
            "_text": text,
            "_chunks": chunks,
        }
        if pages is not None:
            document["pages"] = pages
        document["chunks"] = len(chunks)
        document_store.add(document)
        uploaded.append(document_store.public(document))

    return uploaded


@router.delete("/{document_id}", status_code=204)
async def delete_document(document_id: str) -> None:
    document = document_store.get(document_id)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")
    path = document.get("_path")
    if path:
        try:
            Path(path).unlink(missing_ok=True)
        except OSError:
            pass
    document_store.remove(document_id)


@router.delete("", status_code=204)
async def clear_documents() -> None:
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
