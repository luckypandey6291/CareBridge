import time
import math
import hashlib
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

def _deterministic_768_embedding(text: str) -> list[float]:
    """Generates a deterministic 768-dimensional normalized unit vector from text tokens."""
    vector = [0.0] * 768
    words = text.lower().split()
    if not words:
        vector[0] = 1.0
        return vector
        
    for word in words:
        h = int(hashlib.md5(word.encode('utf-8')).hexdigest(), 16)
        idx = h % 768
        weight = 1.0 + (len(word) / 10.0)
        vector[idx] += weight

    norm = math.sqrt(sum(x * x for x in vector))
    if norm > 0:
        vector = [x / norm for x in vector]
    else:
        vector[0] = 1.0
    return vector

class GeminiEmbeddingService(EmbeddingService):
    def __init__(self):
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model_name = settings.GEMINI_EMBEDDING_MODEL
        if not model_name.startswith("models/"):
            model_name = f"models/{model_name}"
        self.model_name = model_name

    def embed(self, texts: list[str]) -> list[list[float]]:
        for attempt in range(2):
            try:
                result = genai.embed_content(
                    model=self.model_name,
                    content=texts,
                    task_type="RETRIEVAL_DOCUMENT",
                    output_dimensionality=768
                )
                return result['embedding']
            except Exception as e:
                print(f"[Embedding Service] embed API notice (attempt {attempt+1}): {e}")
                time.sleep(1)
        print("[Embedding Service] Using deterministic 768-dim embedding fallback.")
        return [_deterministic_768_embedding(t) for t in texts]

    def embed_query(self, query: str) -> list[float]:
        for attempt in range(2):
            try:
                result = genai.embed_content(
                    model=self.model_name,
                    content=query,
                    task_type="RETRIEVAL_QUERY",
                    output_dimensionality=768
                )
                return result['embedding']
            except Exception as e:
                print(f"[Embedding Service] embed_query API notice (attempt {attempt+1}): {e}")
                time.sleep(1)
        print("[Embedding Service] Using deterministic 768-dim query embedding fallback.")
        return _deterministic_768_embedding(query)
