DocuMind AI – AI-Powered Document Intelligence Chatbot

DocuMind AI is an AI-powered document intelligence chatbot that allows users to upload documents, extract information, generate summaries, and interact with their files through natural language conversations.

The application combines a modern conversational interface with locally hosted Large Language Models (LLMs) to provide an interactive document analysis experience without depending on paid external AI APIs.

Overview

Managing and understanding lengthy documents can be time-consuming. DocuMind AI simplifies this process by allowing users to upload documents and ask questions directly about their content.

Instead of manually searching through pages, users can interact with their documents using an AI-powered conversational interface.

Key Features

- Document Upload: Upload documents directly through the chat interface.
- AI-Powered Summarization: Generate concise summaries of lengthy documents.
- Document Question Answering: Ask questions and receive context-aware answers based on uploaded documents.
- Text Extraction: Extract and process text from supported document formats.
- Conversational Interface: Interact with documents through natural language.
- Document Search: Find relevant information within uploaded documents.
- Local AI Integration: Run AI models locally using Ollama without requiring paid AI API subscriptions.
- Modern UI: Clean, responsive interface inspired by modern AI assistants.

Technology Stack

Component| Technology
Frontend| React.js
Programming Language| JavaScript
Styling| CSS
Backend| Python / Flask
AI Model Runtime| Ollama
Language Model| DeepSeek-R1 (1.5B)
Document Processing| Python-based document extraction
API Communication| REST API
Version Control| Git & GitHub

System Architecture

The application follows a frontend-backend architecture integrated with a locally hosted AI model.

1. Frontend: Provides the user interface for document uploads and conversations.
2. Backend: Handles API requests, document processing, and communication with the AI model.
3. Document Processing: Extracts text and prepares document content for analysis.
4. AI Integration: Sends relevant document context to the locally hosted language model.
5. Response Generation: Generates answers and summaries based on the provided document content.
6. User Interface: Displays AI-generated responses in the conversation.

Project Structure

DocuMind-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── assets/
│   │   ├── pages/
│   │   ├── styles/
│   │   └── App.jsx
│   └── package.json
│
├── backend/
│   ├── app.py
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── requirements.txt
│
├── README.md
└── .gitignore

Note: Adjust the structure above to match the actual folders and files in your repository.

Getting Started

Prerequisites

Install the following before running the application:

- Python 3.10+
- Node.js and npm
- Git
- Ollama

1. Clone the Repository

git clone https://github.com/Suhas810/documind-ai.git
cd documind-ai

2. Set Up the AI Model

Download and install Ollama from:

https://ollama.com/

Pull the DeepSeek-R1 1.5B model:

ollama pull deepseek-r1:1.5b

Start Ollama:

ollama serve

3. Set Up the Backend

Navigate to the backend directory:

cd backend

Create a virtual environment:

python -m venv venv

Activate it on Windows:

venv\Scripts\activate

Install dependencies:

pip install -r requirements.txt

Start the backend server using the project's configured entry point.

For example:

python app.py

4. Set Up the Frontend

Open another terminal:

cd frontend

Install dependencies:

npm install

Start the development server:

npm run dev

Open the local URL displayed in the terminal to access DocuMind AI.

Application Workflow

        User
          |
          v
    Document Upload
          |
          v
   Backend Processing
          |
          v
    Text Extraction
          |
          v
   Document Context
          |
          v
     Ollama Runtime
          |
          v
   DeepSeek-R1 Model
          |
          v
   AI Response Generation
          |
          v
    Chat Interface

Use Cases

- Students analyzing academic notes and study materials.
- Researchers reviewing research papers.
- Professionals extracting information from business documents.
- Users summarizing lengthy reports and PDF files.
- Anyone who wants to interact with documents using AI.

Future Enhancements

- Support for additional document formats.
- Multi-document conversational analysis.
- Improved retrieval-augmented generation (RAG).
- Chat history and document management.
- Enhanced response accuracy and context handling.
- Support for additional locally hosted language models.
- Improved document search and retrieval.

Privacy and Local AI

DocuMind AI is designed to support local AI processing through Ollama. This allows users to run supported language models on their own machines rather than relying on paid external AI APIs.

Actual document privacy depends on the application's implementation and configuration.

Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push the branch.
5. Submit a Pull Request.

---

DocuMind AI – Making Document Interaction Smarter with Local AI.
