import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.main import app
from app.database import get_db, Base
from app.config import settings
import asyncio

# Use the existing database URL
# In a real CI/CD, this should be a separate test DB
DB_URL = settings.DATABASE_URL

@pytest_asyncio.fixture(scope="function")
async def db_engine():
    """Create async engine for the test session."""
    engine = create_async_engine(DB_URL, pool_size=5, max_overflow=0)
    yield engine
    await engine.dispose()

@pytest_asyncio.fixture(scope="function")
async def db_session(db_engine):
    """
    Create a fresh database session for a test.
    Rolls back the transaction after the test is complete.
    """
    connection = await db_engine.connect()
    transaction = await connection.begin()
    
    session_factory = async_sessionmaker(bind=connection, expire_on_commit=False, class_=AsyncSession)
    session = session_factory()

    yield session

    await session.close()
    await transaction.rollback()
    await connection.close()

@pytest_asyncio.fixture(scope="function")
async def client(db_session):
    """
    Create a generic AsyncClient with database dependency override.
    """
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    
    # Use ASGITransport for newer httpx versions to avoid deprecation warnings if any
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    
    app.dependency_overrides.clear()
