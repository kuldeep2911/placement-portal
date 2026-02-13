"""
Application Configuration
Loads settings from environment variables with Pydantic
"""
from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional
from urllib.parse import quote_plus


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Application
    APP_NAME: str = "MUJ Placement Portal"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    API_PREFIX: str = "/api"
    
    # Security
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ACTIVATION_TOKEN_EXPIRE_HOURS: int = 48
    
    # Database
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_DB: str = "placement_portal"
    
    # Allow explicit DATABASE_URL override (Standard Railway Env Var)
    from pydantic import Field
    DATABASE_URL_OVERRIDE: Optional[str] = Field(None, validation_alias="DATABASE_URL")

    @property
    def DATABASE_URL(self) -> str:
        # 1. Use Override if exists (Railway/Production)
        if self.DATABASE_URL_OVERRIDE:
            url = self.DATABASE_URL_OVERRIDE
            # Fix protocol for Async Driver (SQLAlchemy + Psycopg 3)
            # We MUST use postgresql+psycopg_async:// for create_async_engine
            if url.startswith("postgres://"):
                url = url.replace("postgres://", "postgresql+psycopg_async://", 1)
            elif url.startswith("postgresql://"):
                url = url.replace("postgresql://", "postgresql+psycopg_async://", 1)
            elif url.startswith("postgresql+psycopg://"):
                 url = url.replace("postgresql+psycopg://", "postgresql+psycopg_async://", 1)
            
            # Log masked URL for debugging (Safety first!)
            safe_url = url.split("@")[-1] if "@" in url else "UNKNOWN"
            print(f"DEBUG: Configured Async DB URL: ...@{safe_url}", flush=True)
            return url
            
        # 2. Fallback to Components (Local Dev)
        encoded_password = quote_plus(self.POSTGRES_PASSWORD)
        return f"postgresql+psycopg_async://{self.POSTGRES_USER}:{encoded_password}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
    
    @property
    def SYNC_DATABASE_URL(self) -> str:
        if self.DATABASE_URL_OVERRIDE:
             # Convert whatever we have to basic postgresql://
            url = self.DATABASE_URL_OVERRIDE
            url = url.replace("postgresql+psycopg://", "postgresql://")
            url = url.replace("postgresql+psycopg_async://", "postgresql://")
            url = url.replace("postgres://", "postgresql://")
            return url
            
        encoded_password = quote_plus(self.POSTGRES_PASSWORD)
        return f"postgresql://{self.POSTGRES_USER}:{encoded_password}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
    
    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    
    # Email
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = "your-email@gmail.com"
    SMTP_PASSWORD: str = "your-app-password"
    SMTP_FROM_EMAIL: str = "admin@placement.portal"
    
    # Resend API
    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "Placement Portal <noreply@placement.portal>"
    
    # Storage (Supabase)
    SUPABASE_URL: str = "https://your-project.supabase.co"
    SUPABASE_KEY: str = "your-service-role-key"
    SUPABASE_BUCKET: str = "placement-portal"
    SMTP_FROM_NAME: str = "MUJ Placement Portal"
    
    # File Storage
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE_MB: int = 10
    ALLOWED_EXTENSIONS: list = ["pdf", "doc", "docx", "jpg", "jpeg", "png"]
    
    # Frontend URL (for activation links)
    FRONTEND_URL: str = "http://localhost:3000"
    
    # OpenAI API Key
    OPENAI_API_KEY: str = ""
    
    # Groq API Key for LLM Query Parsing
    GROQ_API_KEY: str = ""
    
    # CORS
    CORS_ORIGINS: list = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()


settings = get_settings()
