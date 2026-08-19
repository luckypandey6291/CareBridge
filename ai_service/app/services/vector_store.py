import json
import psycopg2
import numpy as np
from app.config import settings

class VectorStore:
    def get_connection(self):
        conn = psycopg2.connect(
            host=settings.DB_HOST,
            port=settings.DB_PORT,
            dbname=settings.DB_NAME,
            user=settings.DB_USER,
            password=settings.DB_PASSWORD
        )
        return conn

    def store_chunks(self, document_id: str, chunks: list[dict]):
        conn = self.get_connection()
        with conn:
            with conn.cursor() as cur:
                # Idempotent: delete existing chunks first
                cur.execute("DELETE FROM policy_chunks WHERE document_id = %s", (document_id,))
                
                # Batch insert
                for chunk in chunks:
                    cur.execute(
                        "INSERT INTO policy_chunks (id, document_id, page_number, section_heading, chunk_text, chunk_index, embedding) "
                        "VALUES (gen_random_uuid(), %s, %s, %s, %s, %s, %s)",
                        (document_id, chunk['page_number'], chunk['section_heading'], chunk['chunk_text'], chunk['chunk_index'], chunk['embedding'])
                    )
        conn.close()

    def search_similar(self, document_id: str, query_embedding: list[float], top_k: int = 5) -> list[dict]:
        conn = self.get_connection()
        results = []
        try:
            with conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT id, page_number, section_heading, chunk_text, embedding "
                        "FROM policy_chunks WHERE document_id = %s",
                        (document_id,)
                    )
                    rows = cur.fetchall()
                    
                    if not rows:
                        return []

                    q_vec = np.array(query_embedding, dtype=np.float64)
                    q_norm = np.linalg.norm(q_vec)
                    
                    candidates = []
                    for row in rows:
                        c_id, page_num, section, text, emb = row
                        if emb:
                            e_vec = np.array(emb, dtype=np.float64)
                            e_norm = np.linalg.norm(e_vec)
                            if q_norm > 0 and e_norm > 0:
                                sim = float(np.dot(q_vec, e_vec) / (q_norm * e_norm))
                            else:
                                sim = 0.0
                        else:
                            sim = 0.0
                            
                        candidates.append({
                            'id': str(c_id),
                            'page_number': page_num,
                            'section_heading': section,
                            'chunk_text': text,
                            'similarity': sim
                        })

                    candidates.sort(key=lambda x: x['similarity'], reverse=True)
                    results = candidates[:top_k]
        finally:
            conn.close()
        return results

    def delete_chunks(self, document_id: str):
        conn = self.get_connection()
        with conn:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM policy_chunks WHERE document_id = %s", (document_id,))
        conn.close()

    def store_analysis(self, document_id: str, analysis: dict):
        conn = self.get_connection()
        with conn:
            with conn.cursor() as cur:
                cur.execute(
                    "INSERT INTO policy_analysis (document_id, analysis_json) VALUES (%s, %s) "
                    "ON CONFLICT (document_id) DO UPDATE SET analysis_json = EXCLUDED.analysis_json",
                    (document_id, json.dumps(analysis))
                )
        conn.close()

    def get_analysis(self, document_id: str) -> dict:
        conn = self.get_connection()
        result = None
        with conn:
            with conn.cursor() as cur:
                cur.execute("SELECT analysis_json FROM policy_analysis WHERE document_id = %s", (document_id,))
                row = cur.fetchone()
                if row:
                    result = row[0]
                    if isinstance(result, str):
                        result = json.loads(result)
        conn.close()
        return result
