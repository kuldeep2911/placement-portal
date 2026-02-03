"""
JD Parser Service
Uses Groq LLM to parse Job Descriptions and extract structured skills
"""
import json
import logging
from typing import List, Dict, Any, Optional
from groq import AsyncGroq
from app.config import settings

logger = logging.getLogger(__name__)

class JDParserService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.client = AsyncGroq(api_key=self.api_key)
        self.model = "llama-3.3-70b-versatile"  # High performance model for parsing

    async def parse_text(self, text: str) -> List[Dict[str, Any]]:
        """
        Parse raw JD text and extract structured skills.
        Returns a list of structured skills.
        """
        if not text or not text.strip():
            return []

        system_prompt = """
        You are an expert Job Description analyzer. Your task is to extract required and preferred skills from the provided JD text.
        
        Analyze the text and identify:
        1. Technical Skills (Programming languages, Frameworks, Databases, Tools)
        2. Soft Skills (Communication, Leadership, etc.)
        3. Domain Knowledge (Finance, Healthcare, AI/ML, etc.)
        
        For each skill, determine:
        - name: Standardized skill name (e.g., "Python", "React.js", "AWS")
        - category: "Technical", "Soft", "Domain", or "Tools"
        - importance: "High" (Required) or "Medium" (Preferred/Good to have)
        
        Output strictly in JSON format as a list of objects:
        [
            {"name": "Python", "category": "Technical", "importance": "High"},
            {"name": "AWS", "category": "Technical", "importance": "Medium"}
        ]
        Do not include any other text, markdown formatting, or explanations. Just the JSON array.
        """

        try:
            completion = await self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Analyze this Job Description:\n\n{text[:10000]}"}  # Limit context
                ],
                model=self.model,
                temperature=0.1,  # Low temperature for extraction
                max_tokens=2000,
            )
            
            content = completion.choices[0].message.content
            # Clean up potential markdown formatting if model adds it despite instructions
            content = content.replace("```json", "").replace("```", "").strip()
            
            skills = json.loads(content)
            return skills
            
        except Exception as e:
            logger.error(f"Error parsing JD text with Groq: {e}")
            # Fallback or empty return on failure
            return []

def get_jd_parser() -> JDParserService:
    return JDParserService()
