import os
from dataclasses import dataclass, field


def _lista(v: str) -> list[str]:
    return [x.strip() for x in v.split(",") if x.strip()]


@dataclass(frozen=True)
class Config:
    supabase_url: str = os.getenv("SUPABASE_URL", "")
    supabase_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    jwt_segredo: str = os.getenv("JWT_SECRET", "troque-este-segredo-em-producao")
    cors: list[str] = field(default_factory=lambda: _lista(os.getenv("CORS_ORIGINS", "http://localhost:5173")))
    bucket: str = os.getenv("STORAGE_BUCKET", "documentos")
    edicao_slug: str = os.getenv("EDICAO_ATUAL", "construsind-2027")
    # minutos de inatividade por papel
    sessao_min: dict = field(default_factory=lambda: {"admin": 60, "developer": 60, "corretor": 600, "sinduscon": 600, "expositor": 240})
    tentativas_max: int = 5
    bloqueio_min: int = 15
    reserva_horas: int = 72


config = Config()
