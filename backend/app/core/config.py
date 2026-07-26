from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 480
    database_url: str = "sqlite:///./ike.db"

    # Optional: when set, the chat engine upgrades from the rule-based
    # multi-turn fallback to real LLM tool-calling (still fully grounded —
    # the model only states facts returned by our deterministic DB tools).
    anthropic_api_key: str | None = None
    claude_model: str = "claude-opus-5"

    class Config:
        env_file = ".env"


settings = Settings()
