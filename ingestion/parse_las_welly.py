"""
ingestion/parse_las_welly.py

Uses `welly` and `lasio` to parse real Volve well logs.
Based on reference: https://discovervolve.com/2020/09/26/navigating-well-log-formats-in-the-volve-oilfield-data-with-the-welly-library/
"""
import sys
import logging
from pathlib import Path
try:
    from welly import Well as WellyWell
except ImportError:
    WellyWell = None

# Allow running from project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

import backend.db.session as db_session
from backend.db.models import Document
from sqlalchemy.orm import Session

logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)

def parse_las_files(las_dir: Path):
    if not WellyWell:
        log.warning("welly library not installed, skipping advanced LAS parsing")
        return
        
    for las_file in las_dir.glob("*.las"):
        log.info(f"Parsing {las_file.name} with welly...")
        try:
            w = WellyWell.from_las(str(las_file))
            # Extract basic metadata that welly fixes up from Volve quirks
            uwi = w.header.get("UWI", {}).get("value", "UNKNOWN")
            
            curves = list(w.data.keys())
            log.info(f"Well {uwi} curves: {curves}")
            
            # Here we would normally chunk the logs and insert into ChromaDB 
            # as text metadata so the Geology agent can query it.
            
        except Exception as e:
            log.error(f"Failed to parse {las_file.name}: {e}")

if __name__ == "__main__":
    las_dir = PROJECT_ROOT / "data" / "raw"
    parse_las_files(las_dir)
