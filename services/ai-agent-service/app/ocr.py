import pytesseract, pdfplumber, re, logging
from PIL import Image

def ocr_image(file_path: str) -> str:
    img = Image.open(file_path)

    custom_config = r'--oem 3 --psm 3'

    text = pytesseract.image_to_string(
        img,
        config=custom_config
    )

    return text

def clean_ocr_text(text: str) -> str:

    text = text.replace("\r", "\n")

    # remove multiple spaces
    text = re.sub(r"[ \t]+", " ", text)

    # normalize line breaks
    text = re.sub(r"\n{2,}", "\n", text)

    return text.strip()

def parse_pdf(file_path: str) -> str:
    text = ""
    watermark_keywords = ["camscanner", "scanned with", "scanned by", "wps office", "adobe scan", "tiny scanner", "page", "scan", "document"]
    
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            # 1. Try reading it as a normal, fast digital PDF first
            page_text = page.extract_text()
            
            # Check if text is empty or suspect to be just scanner watermarks
            is_suspect = False
            if page_text:
                clean_pt = page_text.strip().lower()
                # If short and contains any watermark keyword
                if len(clean_pt) < 100 and any(kw in clean_pt for kw in watermark_keywords):
                    is_suspect = True
            
            # 2. If it comes back empty or is suspect, trigger OCR fallback.
            if not page_text or page_text.strip() == "" or is_suspect:
                logging.info(f"Page {page.page_number} has empty or suspect watermark text. Triggering OCR fallback...")
                
                try:
                    # Convert the PDF page into a high-res PIL Image
                    # (Resolution=300 is standard for medical documents to ensure accuracy)
                    pil_image = page.to_image(resolution=300).original
                    
                    # Run Tesseract OCR directly on the image just created
                    ocr_text = pytesseract.image_to_string(pil_image)
                    
                    if ocr_text and ocr_text.strip() != "":
                        page_text = ocr_text
                except Exception as ocr_err:
                    logging.error(f"OCR fallback failed on page {page.page_number}: {ocr_err}")
                
            # Add the text (either from the digital layer or the OCR) to final string
            if page_text:
                text += page_text + "\n"
                
    return text.strip()

def extract_text(file_path: str, file_type: str) -> str:
    if file_type == "image/png" or file_type == "image/jpeg" or file_type == "image/jpg":
        return ocr_image(file_path)
    elif file_type == "application/pdf":
        return parse_pdf(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def chunk_text_by_lines(text: str, lines_per_chunk: int = 5):
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    chunks = [
        " ".join(lines[i:i+lines_per_chunk])
        for i in range(0, len(lines), lines_per_chunk)
    ]
    return chunks


def pre_chunk(text: str, max_words: int = 400, overlap_words: int = 50) -> list[str]:
    """
    Splits text into chunks of `max_words` while keeping an overlap of `overlap_words` 
    to ensure context (like "Creatinine" and "88") isn't lost across boundaries.
    Replaces chunk_text_by_lines.
    """
    words = text.split()
    chunks = []
    
    if not words:
        return chunks
        
    step_size = max_words - overlap_words
    if step_size <= 0:
        step_size = max_words 
        
    for i in range(0, len(words), step_size):
        chunk_words = words[i : i + max_words]
        chunk = " ".join(chunk_words)
        chunks.append(chunk)
        
    return chunks
