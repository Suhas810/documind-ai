import pytest

from app.core.config import settings
from app.models.store import conversation_store


@pytest.fixture(autouse=True)
def isolate_local_storage(monkeypatch, tmp_path) -> None:
    storage_dir = tmp_path / "storage"
    monkeypatch.setattr(settings, "storage_dir", storage_dir)
    monkeypatch.setattr(settings, "upload_dir", storage_dir / "uploads")
    conversation_store.clear()
