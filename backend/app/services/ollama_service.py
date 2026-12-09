import logging
import math

import httpx

from app.core.config import settings
from app.schemas.health import OllamaHealthResponse

logger = logging.getLogger(__name__)


async def embed_texts(
    texts: list[str],
    transport: httpx.AsyncBaseTransport | None = None,
) -> list[list[float]]:
    """Create local semantic embeddings with the configured Ollama embedding model."""
    if not texts:
        return []
    logger.info(
        "Generating %d text embeddings with Ollama model %s",
        len(texts),
        settings.ollama_embedding_model,
    )
    try:
        async with httpx.AsyncClient(
            base_url=settings.ollama_base_url.rstrip("/"),
            timeout=settings.ollama_timeout_seconds,
            transport=transport,
        ) as client:
            response = await client.post(
                "/api/embed",
                json={"model": settings.ollama_embedding_model, "input": texts},
            )
            response.raise_for_status()
            payload = response.json()
    except httpx.TimeoutException as exc:
        raise RuntimeError("Ollama embedding generation timed out.") from exc
    except httpx.RequestError as exc:
        raise RuntimeError(f"Could not connect to Ollama for embeddings: {exc}") from exc
    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Ollama returned HTTP {exc.response.status_code} while generating embeddings. "
            f"Ensure '{settings.ollama_embedding_model}' is installed."
        ) from exc
    except ValueError as exc:
        raise RuntimeError("Ollama returned an invalid embedding response.") from exc

    embeddings = payload.get("embeddings") if isinstance(payload, dict) else None
    if (
        not isinstance(embeddings, list)
        or len(embeddings) != len(texts)
        or any(
            not isinstance(vector, list)
            or not vector
            or any(
                not isinstance(value, (int, float)) or not math.isfinite(value)
                for value in vector
            )
            for vector in embeddings
        )
    ):
        raise RuntimeError("Ollama returned an unexpected embedding response.")
    logger.info("Generated %d text embeddings", len(embeddings))
    return embeddings


async def check_ollama_status(
    transport: httpx.AsyncBaseTransport | None = None,
) -> OllamaHealthResponse:
    """Check local Ollama reachability and whether the configured model is available."""
    try:
        async with httpx.AsyncClient(
            base_url=settings.ollama_base_url.rstrip("/"),
            timeout=settings.ollama_timeout_seconds,
            transport=transport,
        ) as client:
            response = await client.get("/api/tags")
            response.raise_for_status()
            payload = response.json()
    except httpx.TimeoutException:
        detail = "Ollama did not respond before the connection timeout."
        logger.warning("%s URL: %s", detail, settings.ollama_base_url)
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail=detail,
        )
    except httpx.RequestError as exc:
        detail = f"Could not connect to Ollama: {exc}"
        logger.warning("%s URL: %s", detail, settings.ollama_base_url)
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail=detail,
        )
    except httpx.HTTPStatusError as exc:
        detail = f"Ollama returned HTTP {exc.response.status_code} while listing models."
        logger.warning("%s URL: %s", detail, settings.ollama_base_url)
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail=detail,
        )
    except ValueError:
        detail = "Ollama returned an invalid response while listing models."
        logger.warning("%s URL: %s", detail, settings.ollama_base_url)
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail=detail,
        )

    models_data = payload.get("models") if isinstance(payload, dict) else None
    if not isinstance(models_data, list):
        logger.warning("Ollama returned an invalid model list from %s", settings.ollama_base_url)
        return OllamaHealthResponse(
            status="unavailable",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=[],
            detail="Ollama returned an unexpected response while listing models.",
        )

    available_models = [
        model["name"]
        for model in models_data
        if isinstance(model, dict) and isinstance(model.get("name"), str)
    ]
    model_available = settings.ollama_model in available_models
    if not model_available:
        detail = (
            f"Model '{settings.ollama_model}' is not installed. "
            f"Available models: {', '.join(available_models) or 'none'}."
        )
        logger.info("%s", detail)
        return OllamaHealthResponse(
            status="model_missing",
            ollama_url=settings.ollama_base_url,
            model=settings.ollama_model,
            model_available=False,
            available_models=available_models,
            detail=detail,
        )

    return OllamaHealthResponse(
        status="connected",
        ollama_url=settings.ollama_base_url,
        model=settings.ollama_model,
        model_available=True,
        available_models=available_models,
        detail="Ollama is reachable and the configured model is available.",
    )


async def generate_answer(
    prompt: str,
    transport: httpx.AsyncBaseTransport | None = None,
    system: str | None = None,
) -> str:
    """Generate a response from Ollama using the configured model."""
    logger.info("Generating answer with Ollama model %s", settings.ollama_model)
    try:
        async with httpx.AsyncClient(
            base_url=settings.ollama_base_url.rstrip("/"),
            timeout=settings.ollama_timeout_seconds,
            transport=transport,
        ) as client:
            request_payload = {
                "model": settings.ollama_model,
                "prompt": prompt,
                "stream": False,
            }
            if system:
                request_payload["system"] = system
            response = await client.post("/api/generate", json=request_payload)
            response.raise_for_status()
            payload = response.json()
    except httpx.TimeoutException as exc:
        raise RuntimeError("Ollama did not respond before the connection timeout.") from exc
    except httpx.RequestError as exc:
        raise RuntimeError(f"Could not connect to Ollama: {exc}") from exc
    except httpx.HTTPStatusError as exc:
        raise RuntimeError(
            f"Ollama returned HTTP {exc.response.status_code} while generating an answer."
        ) from exc
    except ValueError as exc:
        raise RuntimeError("Ollama returned an invalid response.") from exc

    if not isinstance(payload, dict) or not isinstance(payload.get("response"), str):
        raise RuntimeError("Ollama returned an unexpected generation response.")
    logger.info("Ollama answer generation completed")
    return payload["response"].strip()
