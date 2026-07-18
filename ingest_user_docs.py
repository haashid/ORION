import os
import sys

# Allow running from project root
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from backend.services.ekv_service import upload_document

def ingest():
    base_dir = "data/documents"
    if not os.path.exists(base_dir):
        print(f"Directory {base_dir} does not exist.")
        return
        
    for user in os.listdir(base_dir):
        user_dir = os.path.join(base_dir, user)
        if not os.path.isdir(user_dir):
            continue
            
        for filename in os.listdir(user_dir):
            file_path = os.path.join(user_dir, filename)
            doc_type = "unknown"
            if filename.endswith(".csv"):
                doc_type = "production_data" if "production" in filename else ("seismic_data" if "seismic" in filename else "core_analysis")
            elif filename.endswith(".txt"):
                doc_type = "daily_drilling_report" if "drilling" in filename else "equipment_specs"
            elif filename.endswith(".md"):
                doc_type = "hse_incident_report"
            elif filename.endswith(".json"):
                doc_type = "well_log"
            elif filename.endswith(".png"):
                doc_type = "image"
                
            department = "exploration"
            project = "volve_field"
            well_id = "15/9-F-5"
            
            if "seismic" in doc_type or "core" in doc_type:
                department = "exploration_geologist"
            elif "drilling" in doc_type:
                department = "drilling_engineer"
            elif "production" in doc_type:
                department = "production_engineer"
            elif "hse" in doc_type:
                department = "hse_officer"
            elif "equipment" in doc_type:
                department = "maintenance_engineer"
            elif "well_log" in doc_type:
                department = "reservoir_engineer"
                
            try:
                upload_document(
                    department=department,
                    project=project,
                    well_id=well_id,
                    doc_type=doc_type,
                    folder_path=f"documents/{user}",
                    source_path=file_path,
                    uploaded_by=user
                )
                print(f"Uploaded {file_path} for {user}")
            except Exception as e:
                print(f"Failed to upload {file_path}: {e}")

if __name__ == "__main__":
    ingest()
