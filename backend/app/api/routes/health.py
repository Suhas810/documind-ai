from fastapi import APIRouter, Response

from app.schemas.health import HealthResponse, OllamaHealthResponse
from app.services.ollama_service import check_ollama_status

router = APIRouter()


@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse()


@router.get(
    "/api/health/ollama",
    response_model=OllamaHealthResponse,
    responses={503: {"model": OllamaHealthResponse}},
)
async def ollama_health_check(response: Response) -> OllamaHealthResponse:
    status = await check_ollama_status()
    if status.status != "connected":
        response.status_code = 503
    return status
