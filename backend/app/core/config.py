import enum
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Points to backend/.env no matter where you run from
ENV_FILE = Path(__file__).resolve().parent.parent.parent / ".env"


class PaddleEnvironment(str, enum.Enum):
    sandbox = "sandbox"
    production = "production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    # Database
    DATABASE_URL: str

    # Clerk
    CLERK_FRONTEND_API_URL: str
    CLERK_SECRET_KEY: str  # used server-side to delete users via Clerk REST API

    # ─── Paddle Billing ──────────────────────────────────────────────────────
    # Sandbox creds live alongside production creds — we toggle environments
    # by flipping PADDLE_ENVIRONMENT and the 6 PADDLE_PRICE_* values.
    PADDLE_ENVIRONMENT: PaddleEnvironment = PaddleEnvironment.sandbox
    PADDLE_API_KEY: str               # server-side, used for REST calls (customer portal, plan changes)
    PADDLE_WEBHOOK_SECRET: str        # endpoint secret per notification destination
    PADDLE_CLIENT_TOKEN: str          # safe to expose; passed to Paddle.js initialize

    # Plan price IDs (one per plan × billing cycle).
    # Source of truth for plan ↔ price mapping is `app/core/plans.py::PADDLE_PRICE_MAP`,
    # which is what webhook handlers consult to derive plan + cycle from a price_id.
    PADDLE_PRICE_STARTER_MONTHLY: str
    PADDLE_PRICE_STARTER_ANNUAL: str
    PADDLE_PRICE_GROWTH_MONTHLY: str
    PADDLE_PRICE_GROWTH_ANNUAL: str
    PADDLE_PRICE_PRO_MONTHLY: str
    PADDLE_PRICE_PRO_ANNUAL: str

    # Static customer portal link (fallback when API portal-sessions call fails)
    PADDLE_PORTAL_URL: str = ""

    # Cloudinary
    CLOUDINARY_CLOUD_NAME: str
    CLOUDINARY_API_KEY: str
    CLOUDINARY_API_SECRET: str

    # Redis (Upstash)
    REDIS_URL: str

    # App
    ENVIRONMENT: str = "development"
    FRONTEND_URL: str = "http://localhost:3000"
    SECRET_KEY: str = "change-me-in-production"  # used for kitchen display JWT signing
    SENTRY_DSN: str = ""  # optional — leave empty to disable Sentry
    ADMIN_EMAILS: str = ""  # comma-separated list of admin emails

    # Email (Resend — free tier: 3000 emails/month)
    RESEND_API_KEY: str = ""  # leave empty to disable emails
    EMAIL_FROM: str = "noreply@qorobi.io"

    # Web Push (VAPID) — generate once with: python -c "from py_vapid import Vapid; v=Vapid(); v.generate_keys(); print(v.private_key, v.public_key)"
    # Or use: npx web-push generate-vapid-keys
    VAPID_PRIVATE_KEY: str = ""   # leave empty to disable push notifications
    VAPID_PUBLIC_KEY: str = ""
    VAPID_CLAIMS_EMAIL: str = ""  # e.g. admin@qorobi.io

    @property
    def CLERK_JWKS_URL(self) -> str:
        return f"{self.CLERK_FRONTEND_API_URL}/.well-known/jwks.json"

    @property
    def is_dev(self) -> bool:
        return self.ENVIRONMENT == "development"

    @property
    def paddle_api_base_url(self) -> str:
        """Paddle Billing API base URL. Sandbox and production are separate hosts."""
        if self.PADDLE_ENVIRONMENT == PaddleEnvironment.production:
            return "https://api.paddle.com"
        return "https://sandbox-api.paddle.com"


settings = Settings()
