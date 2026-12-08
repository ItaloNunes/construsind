# Construsind 2027 — plataforma

Landing page, CRM de expositores, propostas e financeiro da Feira da Construção Civil do Sinduscon Oeste.

| Pasta | O que é | Onde roda |
|---|---|---|
| `frontend/` | React + Vite + TS + Tailwind (landing, painel `/painel`, portal `/portal`) | Vercel |
| `backend/` | FastAPI (regras de negócio, login próprio, PDFs) | Render |
| `supabase/migrations/` | Banco (Postgres) em migrações numeradas | Supabase |

## Rodar local
```powershell
# API com banco em memória (sem Supabase), login admin / Senha123
cd backend; python -m venv .venv; .venv\Scripts\activate; pip install -r requirements.txt
python -m scripts.servidor_demo

# Frontend
cd frontend; npm install; $env:VITE_API_URL="http://localhost:8000"; npm run dev
```

## Antes de publicar
`cd backend && pytest -q` · `cd frontend && npm run build` (roda o typecheck).
