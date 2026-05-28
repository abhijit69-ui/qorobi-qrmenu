import asyncio
import logging
from contextlib import asynccontextmanager

import sentry_sdk
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.router import api_router
from app.core.redis import close_redis, ping as redis_ping
from app.core import metrics
from app.services.analytics_flush import flush_loop, stop_flush, flush_once
from app.services.order_cleanup import cleanup_loop, stop_cleanup

logging.basicConfig(
    level=logging.DEBUG if settings.is_dev else logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("qorobi")

if settings.SENTRY_DSN:
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.ENVIRONMENT,
        traces_sample_rate=0.1,
        send_default_pii=False,
    )


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ──────────────────────────────────────────────
    if await redis_ping():
        logger.info("Redis connection healthy")
    else:
        logger.warning(
            "Redis unreachable at startup — analytics will fall back to direct DB writes"
        )

    flush_task = asyncio.create_task(flush_loop(), name="analytics_flush")
    logger.info("Analytics flush worker started")

    cleanup_task = asyncio.create_task(cleanup_loop(), name="order_cleanup")
    logger.info("Order cleanup worker started")

    try:
        yield
    finally:
        # ── Shutdown ─────────────────────────────────────────
        logger.info("Shutting down — draining analytics buffer")
        stop_flush()
        stop_cleanup()
        flush_task.cancel()
        cleanup_task.cancel()
        try:
            await flush_task
        except asyncio.CancelledError:
            pass
        try:
            await cleanup_task
        except asyncio.CancelledError:
            pass

        # Final drain so we don't lose buffered events
        try:
            scans, views = await flush_once()
            if scans or views:
                logger.info("Final flush: %d scans, %d item views", scans, views)
        except Exception:
            logger.exception("Final analytics flush failed")

        await close_redis()


app = FastAPI(
    title="Qorobi API",
    version="1.0.0",
    docs_url="/docs" if settings.is_dev else None,
    redoc_url="/redoc" if settings.is_dev else None,
    lifespan=lifespan,
)

origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    settings.FRONTEND_URL,
    "https://qorobi.io",
    "https://www.qorobi.io",
    "https://app.qorobi.io",
    "https://qorobi.vercel.app"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # Webhook endpoint is server-to-server — exclude from CORS by not matching it.
    # FastAPI CORS middleware only adds headers when Origin header is present,
    # so Paddle's server calls (no Origin) are unaffected regardless.
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    if not settings.is_dev:
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    # M6: Webhook endpoint is server-to-server — remove CORS headers Paddle doesn't need
    if request.url.path.startswith("/api/v1/webhooks/"):
        for header in ["Access-Control-Allow-Origin", "Access-Control-Allow-Credentials",
                       "Access-Control-Allow-Methods", "Access-Control-Allow-Headers"]:
            if header in response.headers:
                del response.headers[header]
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    detail = str(exc) if settings.is_dev else "Internal server error"
    return JSONResponse(
        status_code=500,
        content={"detail": detail},
        headers={
            "Access-Control-Allow-Origin": request.headers.get("origin", "*"),
            "Access-Control-Allow-Credentials": "true",
        },
    )


app.include_router(api_router, prefix="/api/v1")


@app.get("/health", tags=["Health"])
async def health_check():
    redis_ok = await redis_ping()
    return {
        "status": "ok",
        "environment": settings.ENVIRONMENT,
        "redis": "ok" if redis_ok else "down",
        "metrics": metrics.snapshot(),
    }
