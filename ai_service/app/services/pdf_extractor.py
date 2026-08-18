import fitz
import pytesseract
from PIL import Image
from dataclasses import dataclass
import logging

logger = logging.getLogger(__name__)

@dataclass
class PageContent:
    page_number: int
    text: str
    extraction_method: str

def extract_pdf_content(file_bytes: bytes) -> tuple[list[PageContent], int]:
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = []
    for i in range(len(doc)):
        page = doc[i]
        text = page.get_text()
        method = "text"
        
        # If <50 non-whitespace chars, try OCR
        if len("".join(text.split())) < 50:
            try:
                pix = page.get_pixmap(dpi=300)
                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                ocr_text = pytesseract.image_to_string(img)
                if ocr_text.strip():
                    text = ocr_text
                    method = "ocr"
                else:
                    method = "empty"
            except Exception as e:
                logger.warning(f"OCR failed for page {i+1}: {e}")
                method = "empty"
        
        pages.append(PageContent(page_number=i+1, text=text, extraction_method=method))
        
    return pages, len(doc)
