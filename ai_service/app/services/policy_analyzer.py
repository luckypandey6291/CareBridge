import json
import os
import time
import google.generativeai as genai
from app.config import settings

def analyze_policy(chunks: list[dict]) -> dict:
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model_name = settings.GEMINI_MODEL_NAME
    if not model_name.startswith("models/"):
        model_name = f"models/{model_name}"
        
    model = genai.GenerativeModel(
        model_name=model_name,
        generation_config={"response_mime_type": "application/json"}
    )
    
    prompt_path = os.path.join(os.path.dirname(__file__), '..', 'prompts', 'system_analysis.txt')
    with open(prompt_path, 'r', encoding='utf-8') as f:
        system_prompt = f.read()
        
    document_text = "\n\n".join([
        f"[Page {c['page_number']} | Section: {c['section_heading']}]\n{c['chunk_text']}" 
        for c in chunks
    ])

    full_prompt = system_prompt + "\n\n--- DOCUMENT DATA ---\n" + document_text

    max_attempts = 4
    for attempt in range(1, max_attempts + 1):
        try:
            print(f"[Policy Analyzer] Calling Gemini API (attempt {attempt}/{max_attempts})...")
            response = model.generate_content(full_prompt)
            data = json.loads(response.text)
            if isinstance(data, dict):
                return data
            return {"status": "FAILED", "error": "Invalid response format from AI model"}
        except Exception as e:
            err_msg = str(e)
            print(f"[Policy Analyzer] Error on attempt {attempt}: {err_msg}")
            if ("429" in err_msg or "Quota exceeded" in err_msg or "ResourceExhausted" in err_msg) and attempt < max_attempts:
                wait_seconds = attempt * 8
                print(f"[Policy Analyzer] Rate limit hit. Retrying in {wait_seconds} seconds...")
                time.sleep(wait_seconds)
            else:
                return {"status": "FAILED", "error": err_msg}

    return {"status": "FAILED", "error": "Maximum retry attempts exceeded for policy analysis"}
