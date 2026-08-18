import json
import os
import google.generativeai as genai

class RAGService:
    def __init__(self, embedding_service, vector_store, settings):
        self.embedding_service = embedding_service
        self.vector_store = vector_store
        self.settings = settings
        
        genai.configure(api_key=self.settings.GEMINI_API_KEY)
        model_name = self.settings.GEMINI_MODEL_NAME
        if not model_name.startswith("models/"):
            model_name = f"models/{model_name}"
        self.model = genai.GenerativeModel(
            model_name=model_name,
            generation_config={"response_mime_type": "application/json"}
        )
        
        prompt_path = os.path.join(os.path.dirname(__file__), '..', 'prompts', 'system_qa.txt')
        with open(prompt_path, 'r', encoding='utf-8') as f:
            self.system_prompt = f.read()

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
            
        response_text = ""
        try:
            response = self.model.generate_content(prompt)
            response_text = response.text
            answer_dict = json.loads(response_text)
        except Exception as e:
            answer_dict = {
                "answer": response_text if response_text else str(e), 
                "sources": [], 
                "warnings": ["Failed to parse AI JSON response."], 
                "disclaimer": "This is an AI interpretation of your uploaded policy document and does not constitute official insurance advice or guarantee of claim approval."
            }
            
        if max_sim > 0.75:
            confidence = "HIGH"
        elif max_sim > 0.55:
            confidence = "MEDIUM"
        else:
            confidence = "LOW"
            answer_dict.setdefault("warnings", []).append("Insufficient evidence found for this question.")
            
        answer_dict["confidence"] = confidence
        return answer_dict
