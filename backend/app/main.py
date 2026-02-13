"""
MUJ Placement Portal - FastAPI Application
Main application entry point
"""
from contextlib import asynccontextmanager
import sys
import asyncio

# Fix for Windows specific asyncio loop issues with certain drivers
if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.database import init_db, close_db
from app.routers import auth_router, students_router, jobs_router, admin_router, analytics_router, files_router, documents_router
from app.routers.student_explorer import router as student_explorer_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    # Startup
    # 1. Security Check
    if settings.SECRET_KEY == "your-super-secret-key-change-in-production" and not settings.DEBUG:
        raise RuntimeError("CRITICAL SECURITY RISK: You are deploying with the default SECRET_KEY. Set SECRET_KEY env variable!")
    
    # DEBUG: Print DB Config
    db_url = settings.DATABASE_URL
    # Mask password for safe logging
    safe_url = db_url.split("@")[-1] if "@" in db_url else "UNKNOWN"
    print(f"DEBUG: Connecting to Database at: ...@{safe_url}")
    
    # 2. Database Init
    await init_db()
    
    # 3. Observability
    import logging
    logging.getLogger("uvicorn").info(f"Starting application with DB_POOL_SIZE={settings.DB_POOL_SIZE if hasattr(settings, 'DB_POOL_SIZE') else 40}")
    
    # 4. Redis cache
    try:
        from app.core.redis import redis_client
        await redis_client.connect()
    except Exception as e:
        print(f"CRITICAL WARNING: Redis initialization failed: {e}", flush=True)
        # We proceed without Redis
    
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    yield
    # Shutdown
    try:
        await redis_client.close()
    except Exception as e:
        print(f"ERROR: Redis shutdown failed: {e}", flush=True)
    await close_db()


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="College Placement & Internship Management Platform",
    lifespan=lifespan
)

# Health Check
@app.get("/health")
async def health_check():
    """Health check endpoint for Railway/Docker."""
    return {"status": "ok", "version": settings.APP_VERSION}


# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,  # Use configured origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handler
from fastapi.responses import JSONResponse
from fastapi.requests import Request
import logging

logger = logging.getLogger(__name__)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Global exception handler to catch unhandled errors.
    Returns a standardized 500 response and logs the error safely.
    """
    # Pass through HTTPExceptions (400, 401, 403, 404, etc.)
    from fastapi import HTTPException
    from starlette.exceptions import HTTPException as StarletteHTTPException
    if isinstance(exc, (HTTPException, StarletteHTTPException)):
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail}
        )
        
    print(f"CRITICAL: Unhandled exception: {str(exc)}", flush=True)
    logger.error(f"Unhandled exception: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error. Please contact support if this persists.", "path": str(request.url)}
    )

# Include routers
app.include_router(auth_router, prefix=settings.API_PREFIX)
app.include_router(students_router, prefix=settings.API_PREFIX)
app.include_router(jobs_router, prefix=settings.API_PREFIX)
app.include_router(admin_router, prefix=settings.API_PREFIX)
app.include_router(analytics_router, prefix=settings.API_PREFIX)
app.include_router(files_router, prefix=settings.API_PREFIX)
app.include_router(student_explorer_router, prefix=settings.API_PREFIX)
app.include_router(documents_router, prefix=settings.API_PREFIX)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running"
    }


@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


# Mount static files for uploads
if os.path.exists(settings.UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")
