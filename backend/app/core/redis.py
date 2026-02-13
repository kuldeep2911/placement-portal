import redis.asyncio as redis
from app.config import settings

class RedisClient:
    def __init__(self):
        self.redis: redis.Redis = None

    async def connect(self):
        try:
            # Mask password for logging
            safe_url = settings.REDIS_URL
            if "@" in safe_url:
                # Split at the last @ to separate credentials from host
                parts = safe_url.rsplit("@", 1)
                safe_url = f"redis://****:****@{parts[1]}"
            
            print(f"DEBUG: Attempting to connect to Redis at: {safe_url}", flush=True)
            
            self.redis = redis.from_url(
                settings.REDIS_URL, 
                encoding="utf-8", 
                decode_responses=True,
                socket_connect_timeout=5  # Fail fast
            )
            await self.redis.ping()
            print("DEBUG: Successfully connected to Redis", flush=True)
        except Exception as e:
            print(f"ERROR: Redis connection failed: {e}", flush=True)
            self.redis = None

    async def close(self):
        if self.redis:
            try:
                await self.redis.close()
            except Exception as e:
                print(f"ERROR: Redis close failed: {e}", flush=True)

    async def get(self, key: str) -> str:
        if not self.redis:
            # print("DEBUG: Redis get skipped (not connected)", flush=True)
            return None
        try:
            return await self.redis.get(key)
        except Exception as e:
            print(f"ERROR: Redis get failed for key {key}: {e}", flush=True)
            return None

    async def set(self, key: str, value: str, ex: int = None):
        if not self.redis:
            print("DEBUG: Redis set skipped (not connected)", flush=True)
            return
        try:
            await self.redis.set(key, value, ex=ex)
        except Exception as e:
            print(f"ERROR: Redis set failed for key {key}: {e}", flush=True)

    async def delete(self, key: str):
        if not self.redis: return
        try:
            await self.redis.delete(key)
        except Exception as e:
            print(f"ERROR: Redis delete failed for key {key}: {e}", flush=True)

redis_client = RedisClient()
