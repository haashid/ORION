import os
import glob
from pathlib import Path

docs_dir = Path("documents")
processed_dir = Path("data/processed")
processed_dir.mkdir(parents=True, exist_ok=True)

files = glob.glob(str(docs_dir / "*.txt")) + glob.glob(str(docs_dir / "*.md")) + glob.glob(str(docs_dir / "*.csv")) + glob.glob(str(docs_dir / "*.json"))

for file_path in files:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
    
    base_name = Path(file_path).stem
    out_path = processed_dir / f"{base_name}_chunks.txt"
    
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(content)
        
    print(f"Processed {file_path}")
