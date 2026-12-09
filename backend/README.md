# DocuMind AI backend

DocuMind AI's FastAPI backend extracts text from documents, stores persistent
document metadata and ChromaDB vectors locally, and answers document-mode
questions using only relevant retrieved context.

### Setup

Use Python 3.11 or newer:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Start the local Ollama server and install both models:

```powershell
ollama pull deepseek-r1:1.5b
ollama pull nomic-embed-text
ollama serve
```

The Ollama URL and model names can be changed in `backend/.env`.

### Run

From the `backend` directory:

```powershell
python -m uvicorn app.main:app --reload
```

- `GET http://localhost:8000/api/health` checks the API process.
- `GET http://localhost:8000/api/health/ollama` checks Ollama connectivity and
  the configured model. It returns HTTP 503 when Ollama cannot be reached or
  the model is not installed.

### Document processing and chat

Uploads are extracted and split into overlapping chunks, embedded through
Ollama's `nomic-embed-text` model, and persisted in `storage/chroma_db`.
Document metadata is persisted in `storage/documents.sqlite3`; uploaded files
remain in `storage/uploads`. PDF page numbers are retained when available.

Document-mode chat embeds the question, searches only the selected document
IDs, rejects results below the configured relevance threshold, then sends the
retrieved chunks to `deepseek-r1:1.5b` with a document-only system prompt.
If no relevant chunks are found, the backend returns the fixed not-found
response without calling the generation model. General chat remains available
as a separate mode.

Available endpoints:

- `GET /api/documents` to list indexed documents.
- `POST /api/documents/upload` to upload PDF, DOCX, or TXT files.
- `GET /api/documents/{id}/status` to read document processing status.
- `DELETE /api/documents/{id}` to remove a document and its vectors/files.
- `POST /api/chat/ask` to answer a question using document context and Ollama.
- `GET /api/chat/history` to list chat conversations.
- `DELETE /api/chat/history/{id}` to remove a conversation.

`python -m pip install -r requirements.txt` installs the required backend
dependencies, including ChromaDB.
