# DocuMind AI

DocuMind AI is a local-first document intelligence application for uploading files, indexing their content, and asking questions through a conversational interface powered by Ollama.

**Current version:** 1.0.0

## Highlights

- Premium responsive React and TypeScript interface.
- Local document processing with persistent SQLite document metadata and ChromaDB vectors.
- PDF, DOCX, TXT, PNG, JPG, JPEG, and WEBP support.
- Context-aware chat responses with Ollama.
- Retrieved source references in chat responses.
- Document and conversation management.
- Dark, light, and system appearance modes.
- Production UI states for loading, errors, connectivity, permissions, validation, and success feedback.
- Local demo authentication with browser-based accounts and sessions.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS 3 |
| UI and animation | Framer Motion, Lucide React |
| HTTP client | Axios |
| Frontend routing | React Router 7 |
| Backend | Python, FastAPI |
| AI runtime | Ollama |
| Default model | DeepSeek-R1 1.5B |
| Document text extraction | PyPDF, python-docx, Pillow, Tesseract OCR |
| Storage | Local filesystem, SQLite document metadata, and persistent ChromaDB vectors |

## Features

### Workspace

- Dashboard with document, conversation, processing, and system status summaries.
- Recent document and conversation views.
- Local AI system health monitoring.
- Responsive desktop, tablet, and mobile navigation.
- Dark, light, and system theme options.

### Documents

- Drag-and-drop document uploads.
- Multi-file upload support.
- 25 MB per-file upload limit.
- PDF, DOCX, TXT, PNG, JPG, JPEG, and WEBP validation.
- Overlapping text chunks and local semantic embeddings via Ollama `nomic-embed-text`.
- Persistent ChromaDB retrieval scoped to the selected document or documents.
- Upload progress feedback.
- Grid and list views.
- Search and filtering by file type.
- Sorting by name, date, or size.
- Document deletion.
- Indexed, processing, upload, and failed status indicators.

### Chat

- Natural-language document questions.
- Single-document and multi-document context selection.
- Uploaded and existing-document attachments.
- Chat response source references.
- Typing indicators and slow-response feedback.
- Copy, regenerate, and feedback controls.
- Graceful AI, backend, and timeout error handling.

### Application States

The 1.0.0 interface includes reusable states for:

- Empty workspaces and search results.
- Skeleton and operation loading states.
- Upload and processing progress.
- Backend, upload, processing, and AI errors.
- Browser offline/online transitions.
- Slow or timed-out requests.
- 401 session expiration and 403 permission errors.
- Inline login and registration validation.
- Success toasts for completed actions.
- React error boundaries and reduced-motion support.

## Project Structure

```text
DocuMind-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── chat.py
│   │   │       ├── documents.py
│   │   │       └── health.py
│   │   ├── core/
│   │   │   └── config.py
│   │   ├── models/
│   │   │   └── store.py
│   │   ├── schemas/
│   │   ├── services/
│   │   │   ├── document_store.py
│   │   │   ├── ollama_service.py
│   │   │   └── vector_store.py
│   │   └── main.py
│   ├── storage/
│   │   ├── chroma_db/
│   │   └── uploads/
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── chat/
│   │   │   ├── common/
│   │   │   ├── documents/
│   │   │   └── layout/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
│
└── README.md
```

## Prerequisites

- Windows, macOS, or Linux.
- Python 3.11 or newer.
- Node.js 18 or newer.
- npm.
- Ollama.
- Tesseract OCR for image text extraction on Windows and optional platform-specific OCR setup elsewhere.

## Installation

### 1. Clone the repository

```powershell
git clone https://github.com/Suhas810/documind-ai.git
cd documind-ai
```

### 2. Install Ollama and the model

Install Ollama from [https://ollama.com/](https://ollama.com/), then run:

```powershell
ollama pull deepseek-r1:1.5b
ollama pull nomic-embed-text
ollama serve
```

Ollama runs at `http://localhost:11434` by default.

### 3. Configure the backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Available backend settings:

```env
APP_NAME="DocuMind AI"
APP_VERSION=1.0.0
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=deepseek-r1:1.5b
OLLAMA_EMBEDDING_MODEL=nomic-embed-text
OLLAMA_TIMEOUT_SECONDS=120
RAG_RELEVANCE_THRESHOLD=0.55
```

Start the API:

```powershell
python -m uvicorn app.main:app --reload
```

The backend is available at `http://localhost:8000`.

Interactive API documentation is available at:

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### 4. Configure and start the frontend

From a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

The frontend uses `http://localhost:8000` by default and connects to the live
backend unless mock mode is explicitly enabled. Configure it with Vite
environment variables:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_MOCK_MODE=false
```

Set `VITE_MOCK_MODE=true` to use sample frontend data. The default (`false`)
uses the FastAPI backend and real document retrieval.

## Running a Production Build

```powershell
cd frontend
npm run build
npm run preview
```

The production build is written to `frontend/dist`.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/health/ollama` | Check Ollama and model availability |
| GET | `/api/documents` | List uploaded documents |
| POST | `/api/documents/upload` | Upload and process documents |
| GET | `/api/documents/{document_id}/status` | Check document processing status |
| DELETE | `/api/documents/{document_id}` | Delete a document |
| POST | `/api/chat/ask` | Generate a document-grounded or general Ollama answer |
| GET | `/api/chat/history` | List chat conversations |
| DELETE | `/api/chat/history/{conversation_id}` | Delete a conversation |

## Application Workflow

```text
User
  |
  v
Upload or select documents
  |
  v
FastAPI receives and processes files
  |
  v
Text extraction and overlapping chunking
  |
  v
Ollama embeddings stored persistently in ChromaDB
  |
  v
Question embedding and selected-document-only vector search
  |
  v
Relevant context thresholded before DeepSeek-R1 generation
  |
  v
React chat interface displays the answer and sources
```

## Authentication

Version 1.0.0 uses a browser-local demo authentication system:

- Accounts are stored in `localStorage`.
- Passwords are hashed with Web Crypto SHA-256 and a random salt.
- The active session is stored locally.
- Protected application routes require a valid demo session.
- Clearing browser site data removes locally stored accounts and sessions.

This demo authentication is intended for local application use and is not a replacement for server-side authentication or authorization in a deployed multi-user environment.

## Privacy and Local Processing

Document processing and Ollama chat generation run locally when the backend is configured with the local Ollama runtime. Browser account data and application records remain local to the development environment.

For production deployment, add:

- Server-side authentication and authorization.
- Persistent database storage.
- Encrypted secrets and environment management.
- File scanning and malware checks.
- Production HTTPS and CORS configuration.
- Server-side document ownership and authorization.
- Request auditing and centralized error logging.
- Backup, retention, and deletion policies.

## Troubleshooting

### Ollama is unavailable

Verify that Ollama is running:

```powershell
ollama serve
```

Verify that the model exists:

```powershell
ollama list
ollama pull deepseek-r1:1.5b
```

### Backend cannot start

Confirm the virtual environment is active, dependencies are installed, and port `8000` is available.

### Frontend cannot reach the backend

Confirm the FastAPI server is running at `http://localhost:8000`, `VITE_API_BASE_URL` is correct, and `VITE_MOCK_MODE=false` is set for live API mode.

### Image uploads do not extract text

Install Tesseract OCR and ensure it is available to the backend process. On Windows, the backend automatically checks:

```text
C:/Program Files/Tesseract-OCR/tesseract.exe
```

## Contributing

1. Fork the repository.
2. Create a feature branch.
3. Make focused changes.
4. Run the frontend build and relevant tests.
5. Submit a Pull Request with setup and verification details.

## License

License terms should be added before public redistribution.
