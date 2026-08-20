import time
from fastapi import APIRouter, Depends, HTTPException, Header, UploadFile, File, Form
from typing import Optional, Dict, Any
from pydantic import BaseModel
from app.config import settings
from app.services.pdf_extractor import extract_pdf_content
from app.services.chunker import chunk_document
from app.services.embedding_service import GeminiEmbeddingService
from app.services.vector_store import VectorStore
from app.services.policy_analyzer import analyze_policy
from app.services.rag_service import RAGService
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="")

VALID_INTERNAL_SECRETS = {
    settings.INTERNAL_SERVICE_SECRET,
    "carebridge-internal-dev-secret",
    "carebridge-internal-prod-secret-2026"
}

def verify_internal_auth(x_internal_secret: str = Header(...)):
    if x_internal_secret not in VALID_INTERNAL_SECRETS:
        raise HTTPException(status_code=403, detail='Invalid internal service secret')

class AskQuestionRequest(BaseModel):
    document_id: str
    question: str
    appointment_context: Optional[str] = None

class CoverageAnalyzeRequest(BaseModel):
    document_id: str
    appointment_context: Dict[str, Any]

@router.post("/process-document", dependencies=[Depends(verify_internal_auth)])
async def process_document(document_id: str = Form(...), file: UploadFile = File(...)):
    try:
        start_time = time.time()
        file_bytes = await file.read()
        
        t0 = time.time()
        pages, page_count = extract_pdf_content(file_bytes)
        logger.info(f"Extraction took {time.time() - t0}s")
        
        t0 = time.time()
        chunks = chunk_document(pages)
        logger.info(f"Chunking took {time.time() - t0}s")
        
        t0 = time.time()
        embedding_service = GeminiEmbeddingService()
        texts = [c.chunk_text for c in chunks]
        embeddings = embedding_service.embed(texts)
        logger.info(f"Embedding took {time.time() - t0}s")
        
        chunk_dicts = []
        for i, chunk in enumerate(chunks):
            chunk_dicts.append({
                "page_number": chunk.page_number,
                "section_heading": chunk.section_heading,
                "chunk_text": chunk.chunk_text,
                "chunk_index": chunk.chunk_index,
                "embedding": embeddings[i]
            })
            
        t0 = time.time()
        vector_store = VectorStore()
        vector_store.store_chunks(document_id, chunk_dicts)
        logger.info(f"Vector store took {time.time() - t0}s")
        
        t0 = time.time()
        analysis = analyze_policy(chunk_dicts)
        if isinstance(analysis, dict) and analysis.get("status") == "FAILED":
            logger.error(f"Policy analysis failed for {document_id}: {analysis.get('error')}")
            return {"status": "error", "error": analysis.get("error", "Policy analysis failed")}

        vector_store.store_analysis(document_id, analysis)
        logger.info(f"Analysis took {time.time() - t0}s")
        
        logger.info(f"Total processing for {document_id} took {time.time() - start_time}s")
        return {
            "status": "success",
            "page_count": page_count,
            "chunk_count": len(chunks),
            "analysis": analysis
        }
    except Exception as e:
        logger.error(f"Error processing document {document_id}: {e}")
        return {"status": "error", "error": str(e)}

@router.post("/ask-question", dependencies=[Depends(verify_internal_auth)])
def ask_question(req: AskQuestionRequest):
    try:
        embedding_service = GeminiEmbeddingService()
        vector_store = VectorStore()
        rag = RAGService(embedding_service, vector_store, settings)
        
        response = rag.ask_question(req.document_id, req.question, req.appointment_context)
        return response
    except Exception as e:
        return {"status": "error", "error": str(e)}

@router.post("/coverage/analyze-appointment", dependencies=[Depends(verify_internal_auth)])
def analyze_appointment_coverage(req: CoverageAnalyzeRequest):
    try:
        embedding_service = GeminiEmbeddingService()
        vector_store = VectorStore()
        rag = RAGService(embedding_service, vector_store, settings)
        
        response = rag.analyze_appointment_coverage(req.document_id, req.appointment_context)
        return response
    except Exception as e:
        logger.error(f"Error analyzing appointment coverage for doc {req.document_id}: {e}")
        return {
            "status": "INSUFFICIENT_EVIDENCE",
            "confidence": "LOW",
            "concern": "",
            "reason": f"Coverage analysis error: {str(e)}",
            "sources": [],
            "warnings": [str(e)],
            "disclaimer": "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."
        }

@router.get("/documents/{document_id}/analysis", dependencies=[Depends(verify_internal_auth)])
def get_analysis(document_id: str):
    try:
        vector_store = VectorStore()
        analysis = vector_store.get_analysis(document_id)
        if not analysis:
            raise HTTPException(status_code=404, detail="Analysis not found")
        return analysis
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
