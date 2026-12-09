import json
import sqlite3
from contextlib import contextmanager
from threading import Lock
from typing import Iterator

from app.core.config import settings


class DocumentStore:
    def __init__(self) -> None:
        self._lock = Lock()

    def _connect(self) -> sqlite3.Connection:
        settings.storage_dir.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(settings.storage_dir / "documents.sqlite3")
        connection.row_factory = sqlite3.Row
        connection.execute(
            "CREATE TABLE IF NOT EXISTS documents "
            "(id TEXT PRIMARY KEY, payload TEXT NOT NULL)"
        )
        return connection

    @contextmanager
    def _connection(self) -> Iterator[sqlite3.Connection]:
        connection = self._connect()
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def add(self, document: dict) -> None:
        with self._lock:
            with self._connection() as connection:
                connection.execute(
                    "INSERT OR REPLACE INTO documents (id, payload) VALUES (?, ?)",
                    (document["id"], json.dumps(document)),
                )

    def get(self, document_id: str) -> dict | None:
        with self._lock:
            with self._connection() as connection:
                row = connection.execute(
                    "SELECT payload FROM documents WHERE id = ?", (document_id,)
                ).fetchone()
            return json.loads(row["payload"]) if row else None

    def list(self) -> list[dict]:
        with self._lock:
            with self._connection() as connection:
                rows = connection.execute(
                    "SELECT payload FROM documents ORDER BY rowid DESC"
                ).fetchall()
            return [self.public(json.loads(row["payload"])) for row in rows]

    def remove(self, document_id: str) -> bool:
        with self._lock:
            with self._connection() as connection:
                cursor = connection.execute(
                    "DELETE FROM documents WHERE id = ?", (document_id,)
                )
            return cursor.rowcount > 0

    def clear(self) -> int:
        with self._lock:
            with self._connection() as connection:
                count = connection.execute(
                    "SELECT COUNT(*) FROM documents"
                ).fetchone()[0]
                connection.execute("DELETE FROM documents")
            return count

    @staticmethod
    def public(document: dict) -> dict:
        return {key: value for key, value in document.items() if not key.startswith("_")}


document_store = DocumentStore()
