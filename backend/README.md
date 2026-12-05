# DocuMind AI backend

## Stage 1: foundation and Ollama health

This stage provides the FastAPI application, environment-based settings, and
health checks for the API and the local Ollama runtime.

### Setup

Use Python 3.11 or newer:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Start the local Ollama server and ensure `deepseek-r1:1.5b` is available. The
Ollama URL and model can be changed in `backend/.env`.

### Run

From the `backend` directory:

```powershell
python -m uvicorn app.main:app --reload
```

- `GET http://localhost:8000/api/health` checks the API process.
- `GET http://localhost:8000/api/health/ollama` checks Ollama connectivity and
  the configured model. It returns HTTP 503 when Ollama cannot be reached or
  the model is not installed.

### Stage 2: document processing and chat

The backend now provides:

- `GET /api/documents` to list indexed documents.
- `POST /api/documents/upload` to upload PDF, DOCX, or TXT files.
- `DELETE /api/documents/{id}` to remove a document and its uploaded file.
- `POST /api/chat/ask` to answer a question using document context and Ollama.
- `GET /api/chat/history` to list chat conversations.
- `DELETE /api/chat/history/{id}` to remove a conversation.
