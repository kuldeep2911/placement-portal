"""
Database Configuration
Async SQLAlchemy setup with connection pooling
"""
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.util import greenlet_spawn
from sqlalchemy.pool import NullPool
from sqlalchemy.orm import declarative_base
from typing import AsyncGenerator

from app.config import settings




# Optimized for Supabase Transaction Pooler (Pgbouncer)
# Switching to psycopg (v3) because asyncpg has persistent issues with prepared statements
# in transaction mode. Psycopg 3 allows disabling prepared statements via prepare_threshold=None.
engine = create_async_engine(
    settings.DATABASE_URL.replace("postgresql+asyncpg://", "postgresql+psycopg://"),
    echo=settings.DEBUG,
    poolclass=NullPool,
    connect_args={
        "prepare_threshold": None,  # Disable prepared statements in psycopg 3
    },
)

# Session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

# Base class for models
Base = declarative_base()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency for getting async database sessions.
    Use with FastAPI's Depends().
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Initialize database tables."""
    # Import models here to avoid circular imports
    # This ensures they are registered with Base before create_all
    from app.models.job_descriptions import JobDescription
    from app.models.file import StoredFile
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def close_db():
    """Close database connection."""
    await engine.dispose()
