import re
from dataclasses import dataclass
from app.services.pdf_extractor import PageContent

@dataclass
class ChunkData:
    page_number: int
    section_heading: str
    chunk_text: str
    chunk_index: int

def is_heading(line: str) -> bool:
    line = line.strip()
    if not line:
        return False
    # Regex patterns
    if re.match(r'^(Section|ARTICLE)\s+\w+', line, re.IGNORECASE):
        return True
    if re.match(r'^\d+(\.\d+)*\s+[A-Z]', line):
        return True
    if line.isupper() and len(line.split()) > 3:
        return True
    if line.endswith(':') and len(line.split()) < 8:
        return True
    return False

def chunk_document(pages: list[PageContent]) -> list[ChunkData]:
    chunks = []
    chunk_idx = 0
    
    for page in pages:
        current_heading = "General"
        # Split by paragraphs essentially (double newlines if possible, else lines)
        paragraphs = page.text.split('\n\n')
        if len(paragraphs) == 1:
            paragraphs = page.text.split('\n')
            
        current_chunk_text = []
        word_count = 0
        
        for p in paragraphs:
            p = p.strip()
            if not p:
                continue
                
            if is_heading(p):
                if current_chunk_text:
                    chunks.append(ChunkData(
                        page_number=page.page_number,
                        section_heading=current_heading,
                        chunk_text='\n\n'.join(current_chunk_text),
                        chunk_index=chunk_idx
                    ))
                    chunk_idx += 1
                    current_chunk_text = []
                    word_count = 0
                current_heading = p
            else:
                current_chunk_text.append(p)
                word_count += len(p.split())
                
                # Target ~500-800 tokens (words approximation)
                if word_count > 600:
                    chunks.append(ChunkData(
                        page_number=page.page_number,
                        section_heading=current_heading,
                        chunk_text='\n\n'.join(current_chunk_text),
                        chunk_index=chunk_idx
                    ))
                    chunk_idx += 1
                    current_chunk_text = []
                    word_count = 0
        
        if current_chunk_text:
            chunks.append(ChunkData(
                page_number=page.page_number,
                section_heading=current_heading,
                chunk_text='\n\n'.join(current_chunk_text),
                chunk_index=chunk_idx
            ))
            chunk_idx += 1
            
    return chunks
