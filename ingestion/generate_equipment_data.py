import json
import random
import os
from pathlib import Path

# Paths
DATA_DIR = Path("/app/data") if os.path.exists("/app/data") else Path(__file__).parent.parent / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"

def generate_equipment_data():
    """
    Generates synthetic equipment history data for the Predictive Maintenance agent.
    Volve dataset does not contain this data, so this is purely illustrative for the demo.
    """
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    out_path = PROCESSED_DIR / "synthetic_equipment_history.json"
    
    # Generate some realistic looking data for a few pumps/compressors
    equipment = []
    
    # Pump A - Needs maintenance soon
    equipment.append({
        "equipment_id": "PUMP-A-01",
        "type": "Centrifugal Pump",
        "history": [
            {"date": "2025-01-15", "days_since_maintenance": 10, "historical_incident_rate": 0.05},
            {"date": "2025-06-15", "days_since_maintenance": 160, "historical_incident_rate": 0.05},
            {"date": "2026-07-01", "days_since_maintenance": 300, "historical_incident_rate": 0.15}, # High risk
        ]
    })
    
    # Compressor B - Recently maintained
    equipment.append({
        "equipment_id": "COMP-B-02",
        "type": "Gas Compressor",
        "history": [
            {"date": "2025-10-10", "days_since_maintenance": 300, "historical_incident_rate": 0.20},
            {"date": "2025-10-15", "days_since_maintenance": 0, "historical_incident_rate": 0.20}, # Maintenance done
            {"date": "2026-07-01", "days_since_maintenance": 25, "historical_incident_rate": 0.08}, # Low risk
        ]
    })

    with open(out_path, "w") as f:
        json.dump(equipment, f, indent=4)
        
    print(f"Generated synthetic equipment data at {out_path}")

if __name__ == "__main__":
    generate_equipment_data()
