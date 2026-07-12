import kagglehub
import os
import shutil
from pathlib import Path

# Paths
DATA_DIR = Path("/app/data") if os.path.exists("/app/data") else Path(__file__).parent.parent / "data"
RAW_DIR = DATA_DIR / "raw"

def download_volve():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    
    print("Downloading Volve production data from Kaggle...")
    # Download latest version
    path = kagglehub.dataset_download("lamyalbert/volve-production-data")

    print(f"Path to dataset files: {path}")
    
    # Copy files to our raw directory
    for item in os.listdir(path):
        s = os.path.join(path, item)
        d = os.path.join(RAW_DIR, item)
        if os.path.isdir(s):
            shutil.copytree(s, d, dirs_exist_ok=True)
        else:
            shutil.copy2(s, d)
            
    print(f"Data copied to {RAW_DIR}")

if __name__ == "__main__":
    download_volve()
