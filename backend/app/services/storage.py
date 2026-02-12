import logging
import uuid
import os
from datetime import datetime, timedelta
from typing import Optional

from fastapi import UploadFile, HTTPException
from supabase import create_client, Client
from app.config import settings
from app.core.redis import redis_client

logger = logging.getLogger(__name__)

class SupabaseStorageService:
    def __init__(self):
        try:
            self.client: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
            self.bucket_name = settings.SUPABASE_BUCKET
        except Exception as e:
            logger.error(f"Failed to initialize Supabase client: {e}")
            self.client = None

    async def upload_file(self, file: UploadFile, path: str, content_type: str = None) -> str:
        """
        Upload a file to Supabase Storage.
        Returns the internal storage path (e.g., 'resumes/abc.pdf').
        """
        if not self.client:
            raise HTTPException(status_code=503, detail="Storage service unavailable")

        try:
            content = await file.read()
            file_options = {"content-type": content_type or file.content_type}
            
            import asyncio
            loop = asyncio.get_running_loop()
            
            # Upload (overwrite if exists)
            await loop.run_in_executor(
                None,
                lambda: self.client.storage.from_(self.bucket_name).upload(
                    path,
                    content,
                    file_options={"upsert": "true", **file_options}
                )
            )
            
            return path
        except Exception as e:
            logger.error(f"Supabase upload failed: {e}")
            raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")
        finally:
            await file.seek(0)  # Reset file pointer if needed elsewhere

    async def get_signed_url(self, path: str, expiry_seconds: int = 7200) -> Optional[str]:
        """
        Generate a signed URL for a file path, cached in Redis.
        Default expiry: 120 minutes (Redis) / 125 minutes (Supabase).
        """
        if not path or not self.client:
            return None


        # Check Redis Cache
        cache_key = f"signed_url:{path}"
        try:
            cached_url = await redis_client.get(cache_key)
            if cached_url:
                return cached_url
        except Exception as e:
            logger.warning(f"Redis get failed: {e}")

        # Generate new Signed URL
        try:
            import asyncio
            loop = asyncio.get_running_loop()
            
            # Supabase Python client is synchronous for storage operations
            # We must run it in a thread pool to avoid blocking the main event loop
            res = await loop.run_in_executor(
                None,
                lambda: self.client.storage.from_(self.bucket_name).create_signed_url(path, expiry_seconds + 300)
            )
            
            # Helper to extract URL from response (it might be a dict or object)
            signed_url = res if isinstance(res, str) else res.get('signedURL')
            
            if signed_url:
                print(f"DEBUG: Storage - Successfully signed URL", flush=True)
                # Cache in Redis
                try:
                    await redis_client.set(cache_key, signed_url, ex=expiry_seconds)
                except Exception as e:
                    logger.warning(f"Redis set failed: {e}")
                
            return signed_url
        except Exception as e:
            print(f"DEBUG: Storage - Failed to sign URL: {e}", flush=True)
            logger.error(f"Failed to sign URL for {path}: {e}")
            return None

    async def delete_file(self, path: str):
        """Delete a file from storage."""
        if not self.client:
            return
        try:
            import asyncio
            loop = asyncio.get_running_loop()
            await loop.run_in_executor(
                None,
                lambda: self.client.storage.from_(self.bucket_name).remove([path])
            )
            # Invalidate cache
            await redis_client.delete(f"signed_url:{path}")
        except Exception as e:
            logger.error(f"Supabase delete failed: {e}")

# Singleton instance
storage_service = SupabaseStorageService()
