from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import config
from .routes import auth, cadastros, financeiro, publico, vendas

app = FastAPI(title="Construsind API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.cors,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def erro_validacao(_: Request, exc: RequestValidationError):
    campos = ", ".join(str(e["loc"][-1]) for e in exc.errors())
    return JSONResponse(status_code=422, content={"detail": f"Confira os campos: {campos}."})


@app.get("/")
def saude():
    return {"ok": True, "servico": "construsind-api"}


for r in (publico, auth, cadastros, vendas, financeiro):
    app.include_router(r.router)
