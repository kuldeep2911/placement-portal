"""Reset student embeddings to allow re-population"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
from app.config import settings

async def reset():
    engine = create_async_engine(settings.DATABASE_URL)
    async with engine.begin() as conn:
        await conn.execute(text("UPDATE students SET profile_text = NULL, profile_embedding = NULL"))
        print("Reset done!")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(reset())
