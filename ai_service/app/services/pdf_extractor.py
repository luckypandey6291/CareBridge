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
        
        # Only try OCR if text is completely empty
        if not text or len(text.strip()) == 0:
            try:
                pix = page.get_pixmap(dpi=150)
                img = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
                ocr_text = pytesseract.image_to_string(img, timeout=3)
                if ocr_text and ocr_text.strip():
                    text = ocr_text
                    method = "ocr"
                else:
                    method = "empty"
            except Exception as e:
                logger.warning(f"OCR skipped for page {i+1}: {e}")
                method = "empty"
        
        pages.append(PageContent(page_number=i+1, text=text or "", extraction_method=method))
        
    return pages, len(doc)
