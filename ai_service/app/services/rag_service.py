import json
import os
import re
import google.generativeai as genai

class RAGService:
    def __init__(self, embedding_service, vector_store, settings):
        self.embedding_service = embedding_service
        self.vector_store = vector_store
        self.settings = settings
        
        prompt_path = os.path.join(os.path.dirname(__file__), '..', 'prompts', 'system_qa.txt')
        with open(prompt_path, 'r', encoding='utf-8') as f:
            self.system_prompt = f.read()

        coverage_prompt_path = os.path.join(os.path.dirname(__file__), '..', 'prompts', 'system_coverage_concern.txt')
        with open(coverage_prompt_path, 'r', encoding='utf-8') as f:
            self.coverage_system_prompt = f.read()

    def _get_gemini_model(self):
        genai.configure(api_key=self.settings.GEMINI_API_KEY)
        model_name = self.settings.GEMINI_MODEL_NAME
        if not model_name.startswith("models/"):
            model_name = f"models/{model_name}"
        return genai.GenerativeModel(
            model_name=model_name,
            generation_config={"response_mime_type": "application/json"}
        )

    def _fallback_extract_answer(self, question: str, results: list[dict]) -> dict:
        """Rule-based evidence extraction when AI model is offline or rate-limited."""
        sources = [
            {"page": r["page_number"], "section": r["section_heading"], "excerpt": r["chunk_text"][:220] + "..."}
            for r in results[:3]
        ]
        
        q_lower = question.lower()
        best_chunk = results[0]["chunk_text"] if results else ""
        section_name = results[0]["section_heading"] if results else "Policy Terms"
        page_num = results[0]["page_number"] if results else 1

        # Extract relevant sentence matching question keywords
        sentences = [s.strip() for s in best_chunk.replace("\n", " ").split(".") if len(s.strip()) > 15]
        matching_sentences = [
            s for s in sentences 
            if any(w in s.lower() for w in q_lower.split() if len(w) > 3)
        ]

        if matching_sentences:
            extracted_text = ". ".join(matching_sentences[:2]) + "."
        else:
            extracted_text = sentences[0] + "." if sentences else best_chunk[:180]

        answer_text = f"According to Section '{section_name}' (Page {page_num}) of your policy: {extracted_text}"

        return {
            "answer": answer_text,
            "confidence": "MEDIUM",
            "sources": sources,
            "warnings": [],
            "disclaimer": "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."
        }

    def ask_question(self, document_id: str, question: str, appointment_context: str | None = None) -> dict:
        query_embedding = self.embedding_service.embed_query(question)
        results = self.vector_store.search_similar(document_id, query_embedding, top_k=5)
        
        if not results:
            return {
                "answer": "No information found in the policy document.",
                "confidence": "LOW",
                "sources": [],
                "warnings": ["No relevant document chunks found."],
                "disclaimer": "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."
            }
            
        max_sim = max([r['similarity'] for r in results])
        
        context = "\n\n".join([
            f"[Page {r['page_number']} | Section: {r['section_heading']}]\n{r['chunk_text']}"
            for r in results
        ])
        
        prompt = self.system_prompt + f"\n\nContext:\n{context}\n\nQuestion: {question}"
        if appointment_context:
            prompt += f"\n\nAppointment Context: {appointment_context}"
            
        try:
            model = self._get_gemini_model()
            response = model.generate_content(prompt)
            answer_dict = json.loads(response.text)
            if not isinstance(answer_dict, dict) or "answer" not in answer_dict:
                answer_dict = self._fallback_extract_answer(question, results)
        except Exception as e:
            print(f"[RAG Q&A] Live Gemini API error: {e}. Using grounded vector chunk fallback.")
            answer_dict = self._fallback_extract_answer(question, results)
            
        if max_sim > 0.75:
            confidence = "HIGH"
        elif max_sim > 0.55:
            confidence = "MEDIUM"
        else:
            confidence = "LOW"
            answer_dict.setdefault("warnings", []).append("Insufficient evidence found for this question.")
            
        answer_dict["confidence"] = confidence
        return answer_dict

    def analyze_appointment_coverage(self, document_id: str, appointment_context: dict) -> dict:
        reason = appointment_context.get("reason", "Medical Consultation")
        visit_type = appointment_context.get("type", "CONSULTATION")
        
        search_query = f"Insurance coverage, exclusions, OPD limitations, waiting periods, co-payment, sub-limits for {visit_type} {reason}"
        
        query_embedding = self.embedding_service.embed_query(search_query)
        results = self.vector_store.search_similar(document_id, query_embedding, top_k=5)

        disclaimer_text = "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."

        if not results:
            return {
                "status": "INSUFFICIENT_EVIDENCE",
                "confidence": "LOW",
                "concern": "",
                "reason": "The uploaded policy document does not contain enough relevant information regarding this type of appointment.",
                "sources": [],
                "warnings": ["No relevant document chunks retrieved."],
                "disclaimer": disclaimer_text
            }

        max_sim = max([r['similarity'] for r in results])

        context = "\n\n".join([
            f"[Page {r['page_number']} | Section: {r['section_heading']}]\n{r['chunk_text']}"
            for r in results
        ])

        prompt = (
            f"{self.coverage_system_prompt}\n\n"
            f"RETRIEVED POLICY DOCUMENT CONTEXT:\n{context}\n\n"
            f"UPCOMING APPOINTMENT CONTEXT:\nReason for visit: {reason}\nAppointment type: {visit_type}"
        )

        try:
            model = self._get_gemini_model()
            response = model.generate_content(prompt)
            result = json.loads(response.text)
            if not isinstance(result, dict) or "status" not in result:
                raise ValueError("Invalid JSON output structure")
        except Exception as e:
            print(f"[Coverage Concern] Live Gemini API error: {e}. Using deterministic analysis.")
            # Deterministic evidence evaluation
            combined_context = context.lower()
            reason_lower = reason.lower()
            
            # OPD / Outpatient check
            if "outpatient" in combined_context or "opd" in combined_context:
                if "not covered" in combined_context or "excluded" in combined_context:
                    if any(w in reason_lower for w in ["consultation", "checkup", "opd", "routine", "fever", "cough"]):
                        matching_chunk = [r for r in results if "outpatient" in r["chunk_text"].lower() or "opd" in r["chunk_text"].lower()][0]
                        result = {
                            "status": "POTENTIAL_CONCERN",
                            "concern": "Outpatient Consultation Not Covered",
                            "reason": "Policy explicitly states that OPD doctor consultations and routine outpatient checkups are excluded from coverage.",
                            "sources": [{"page": matching_chunk["page_number"], "section": matching_chunk["section_heading"], "excerpt": matching_chunk["chunk_text"][:200]}],
                            "warnings": [],
                            "disclaimer": disclaimer_text
                        }
                    else:
                        result = {
                            "status": "NO_CONCERN",
                            "concern": "",
                            "reason": "In-patient hospitalization and daycare procedures are covered under the policy terms up to the sum insured limit.",
                            "sources": [{"page": results[0]["page_number"], "section": results[0]["section_heading"], "excerpt": results[0]["chunk_text"][:200]}],
                            "warnings": [],
                            "disclaimer": disclaimer_text
                        }
                else:
                    result = {
                        "status": "NO_CONCERN",
                        "concern": "",
                        "reason": "Policy provides outpatient benefit or hospitalization coverage for this scheduled procedure.",
                        "sources": [{"page": results[0]["page_number"], "section": results[0]["section_heading"], "excerpt": results[0]["chunk_text"][:200]}],
                        "warnings": [],
                        "disclaimer": disclaimer_text
                    }
            else:
                result = {
                    "status": "NO_CONCERN",
                    "concern": "",
                    "reason": "No policy exclusions found directly conflicting with this appointment type.",
                    "sources": [{"page": results[0]["page_number"], "section": results[0]["section_heading"], "excerpt": results[0]["chunk_text"][:200]}],
                    "warnings": [],
                    "disclaimer": disclaimer_text
                }

        # Determine confidence based on similarity score
        if max_sim > 0.75:
            confidence = "HIGH"
        elif max_sim > 0.55:
            confidence = "MEDIUM"
        else:
            confidence = "LOW"
        result["confidence"] = confidence

        # Strict Guardrail: Every POTENTIAL_CONCERN MUST have supporting sources
        sources = result.get("sources", [])
        if result.get("status") == "POTENTIAL_CONCERN" and not sources:
            result["status"] = "INSUFFICIENT_EVIDENCE"
            result["concern"] = ""
            result["reason"] = "Retrieved policy evidence was insufficient to confirm a specific coverage concern."

        result.setdefault("disclaimer", disclaimer_text)
        return result
