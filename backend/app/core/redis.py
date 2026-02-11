import redis.asyncio as redis
from app.config import settings

class RedisClient:
    def __init__(self):
        self.redis: redis.Redis = None

    async def connect(self):
        self.redis = redis.from_url(
            settings.REDIS_URL, 
            encoding="utf-8", 
            decode_responses=True
        )
        await self.redis.ping()

    async def close(self):
        if self.redis:
            await self.redis.close()

    async def get(self, key: str) -> str:
        if not self.redis: return None
        return await self.redis.get(key)

    async def set(self, key: str, value: str, ex: int = None):
        if not self.redis: return
        await self.redis.set(key, value, ex=ex)

    async def delete(self, key: str):
        if not self.redis: return
        await self.redis.delete(key)

redis_client = RedisClient()
