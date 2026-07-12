import pdfplumber
import os
import glob
from pathlib import Path

# Paths
DATA_DIR = Path("/app/data") if os.path.exists("/app/data") else Path(__file__).parent.parent / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"

def parse_reports():
    """
    Parse PDF reports using pdfplumber and save text chunks.
    """
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    pdf_files = glob.glob(str(RAW_DIR / "**/*.pdf"), recursive=True)
    
    if not pdf_files:
        print("No PDF files found in raw directory to parse.")
        return

    for pdf_path in pdf_files:
        print(f"Parsing {pdf_path}...")
        try:
            with pdfplumber.open(pdf_path) as pdf:
                full_text = ""
                for page in pdf.pages:
                    text = page.extract_text()
                    if text:
                        full_text += text + "\n"
                        
            # Simple chunking: split by paragraphs (double newline) or approx 500 words
            chunks = full_text.split("\n\n")
            # Filter empty
            chunks = [c.strip() for c in chunks if len(c.strip()) > 20]
            
            # Save chunks to processed dir
            base_name = Path(pdf_path).stem
            out_path = PROCESSED_DIR / f"{base_name}_chunks.txt"
            
            with open(out_path, "w", encoding="utf-8") as f:
                # Use a separator
                f.write("\n---CHUNK---\n".join(chunks))
                
            print(f"Saved {len(chunks)} chunks to {out_path}")
        except Exception as e:
            print(f"Error parsing {pdf_path}: {e}")

if __name__ == "__main__":
    parse_reports()
