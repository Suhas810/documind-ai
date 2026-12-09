from pathlib import Path
from threading import Lock


class VectorStore:
    def __init__(self) -> None:
        self._lock = Lock()
        self._path: Path | None = None
        self._client = None
        self._collection = None

    def _get_collection(self):
        from chromadb import PersistentClient

        from app.core.config import settings

        path = settings.storage_dir / "chroma_db"
        with self._lock:
            if self._collection is None or self._path != path:
                path.mkdir(parents=True, exist_ok=True)
                self._client = PersistentClient(path=str(path))
                self._collection = self._client.get_or_create_collection(
                    name="documind_chunks",
                    metadata={"hnsw:space": "cosine"},
                )
                self._path = path
            return self._collection

    def add_chunks(
        self,
        document_id: str,
        document_name: str,
        chunks: list[dict],
        embeddings: list[list[float]],
    ) -> None:
        if not chunks or len(chunks) != len(embeddings):
            raise ValueError("Chunk and embedding counts must match and be non-empty.")

        metadatas = []
        for index, chunk in enumerate(chunks):
            metadata = {
                "document_id": document_id,
                "document_name": document_name,
                "chunk_index": index,
            }
            if chunk["page"] is not None:
                metadata["page"] = chunk["page"]
            metadatas.append(metadata)

        self._get_collection().add(
            ids=[f"{document_id}:{index}" for index in range(len(chunks))],
            documents=[chunk["text"] for chunk in chunks],
            embeddings=embeddings,
            metadatas=metadatas,
        )

    def search(
        self,
        embedding: list[float],
        document_ids: list[str],
        limit: int = 5,
    ) -> list[dict]:
        if not document_ids:
            return []
        where = (
            {"document_id": document_ids[0]}
            if len(document_ids) == 1
            else {"document_id": {"$in": document_ids}}
        )
        result = self._get_collection().query(
            query_embeddings=[embedding],
            n_results=limit,
            where=where,
            include=["documents", "metadatas", "distances"],
        )
        ids = result.get("ids", [[]])[0]
        documents = result.get("documents", [[]])[0]
        metadatas = result.get("metadatas", [[]])[0]
        distances = result.get("distances", [[]])[0]
        return [
            {
                "id": chunk_id,
                "text": text,
                "metadata": metadata,
                "distance": distance,
            }
            for chunk_id, text, metadata, distance in zip(
                ids, documents, metadatas, distances
            )
        ]

    def delete_document(self, document_id: str) -> None:
        self._get_collection().delete(where={"document_id": document_id})


vector_store = VectorStore()
