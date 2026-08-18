import time
from abc import ABC, abstractmethod
import google.generativeai as genai
from app.config import settings

class EmbeddingService(ABC):
    @abstractmethod
    def embed(self, texts: list[str]) -> list[list[float]]:
        pass

    @abstractmethod
    def embed_query(self, query: str) -> list[float]:
        pass

class GeminiEmbeddingService(EmbeddingService):
    def __init__(self):
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model_name = settings.GEMINI_EMBEDDING_MODEL
        if not model_name.startswith("models/"):
            model_name = f"models/{model_name}"
        self.model_name = model_name

    def embed(self, texts: list[str]) -> list[list[float]]:
        for attempt in range(3):
            try:
                result = genai.embed_content(
                    model=self.model_name,
                    content=texts,
                    task_type="RETRIEVAL_DOCUMENT",
                    output_dimensionality=768
                )
                return result['embedding']
            except Exception as e:
                if attempt == 2:
                    raise e
                time.sleep(2)
        return []

    def embed_query(self, query: str) -> list[float]:
        for attempt in range(3):
            try:
                result = genai.embed_content(
                    model=self.model_name,
                    content=query,
                    task_type="RETRIEVAL_QUERY",
                    output_dimensionality=768
                )
                return result['embedding']
            except Exception as e:
                if attempt == 2:
                    raise e
                time.sleep(2)
        return []
