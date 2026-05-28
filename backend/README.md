```bash
uv run uvicorn app.main:app --reload     # instead of uvicorn app.main:app --reload
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
ngrok http --domain=deviancy-backer-breath.ngrok-free.dev 8000
uv run alembic upgrade head              # instead of alembic upgrade head
uv run pytest                            # instead of pytest

# 1. Generate migration file (run after every model change)
uv run alembic revision --autogenerate -m "description of what changed"

# 2. Apply migration to Neon
uv run alembic upgrade head

# 3. Rollback one migration (if something goes wrong)
uv run alembic downgrade -1
```
