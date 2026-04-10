"""
Database Configuration
Async SQLAlchemy setup with connection pooling
"""
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.util import greenlet_spawn
from sqlalchemy.orm import declarative_base
from typing import AsyncGenerator

from app.config import settings



# Connection pool tuned for Supabase Transaction Pooler (PGBouncer on port 6543).
# NullPool was exhausting PGBouncer's connection limit because it opens a new TCP
# connection for every single query. QueuePool reuses connections instead.
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    # --- Pool Settings ---
    pool_size=5,           # Keep 5 persistent connections (well under PGBouncer limit)
    max_overflow=10,       # Allow up to 15 total (5+10) during burst traffic
    pool_timeout=30,       # Wait up to 30s for a free connection before raising error
    pool_recycle=300,      # Recycle connections every 5 min (prevents PGBouncer idle kill)
    pool_pre_ping=True,    # Test connection health before using it (handles stale/dead conns)
    connect_args={
        "prepare_threshold": None,  # Disable prepared statements for PGBouncer compatibility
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
