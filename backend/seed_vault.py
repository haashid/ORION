import os
import uuid
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from db.models import Document, VaultFolder, User, Role, Base

# Set up DB connection inside docker
DATABASE_URL = "postgresql://orion:orion_dev@postgres:5432/orion"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

folders_to_create = ["Volve Field Project", "Ghawar Expansion", "Safaniya Offshore"]

# Define mapping: role_name -> list of (filename, doc_type, project_name)
role_files_map = {
    "exploration_geologist": [
        ("seismic_survey.pdf", "seismic_interpretations", "Volve Field Project"),
        ("15_9_F_1_C.las", "well_log", "Volve Field Project"),
    ],
    "reservoir_engineer": [
        ("15_9_F_1_C.las", "well_log", "Volve Field Project"),
        ("volve_production_data.csv", "structured_data", "Volve Field Project"),
    ],
    "drilling_engineer": [
        ("daily_drilling_report.docx", "daily_drilling_report", "Ghawar Expansion"),
    ],
    "production_engineer": [
        ("volve_production_data.csv", "structured_data", "Volve Field Project"),
        ("pump_telemetry.json", "telemetry", "Safaniya Offshore"),
    ],
    "maintenance_engineer": [
        ("equipment_schema.pdf", "manuals", "Volve Field Project"),
        ("img_0.jpg", "inspection_image", "Safaniya Offshore"),
        ("pump_telemetry.json", "telemetry", "Safaniya Offshore"),
    ],
    "hse_officer": [
        ("img_1.jpg", "inspection_image", "Safaniya Offshore"),
        ("safety_guidelines.pdf", "manuals", "Volve Field Project"),
    ],
}

def seed_db():
    session = SessionLocal()
    try:
        from sqlalchemy import text
        # Clear out old data, cascading to dependencies like lessons_learned
        session.execute(text("TRUNCATE TABLE documents CASCADE;"))
        session.execute(text("TRUNCATE TABLE vault_folders CASCADE;"))
        session.commit()
        
        users = session.query(User).all()
        for user in users:
            USERNAME = user.username
            role_obj = session.query(Role).filter_by(role_id=user.role_id).first()
            if not role_obj:
                continue
            role_name = role_obj.role_name
            
            # Admins and Asset Managers get all files
            is_admin = ("admin" in USERNAME or role_name == "asset_manager")
            
            DATA_DIR = os.path.join("/app/data", "documents", USERNAME)
            os.makedirs(DATA_DIR, exist_ok=True)
            
            print(f"Seeding data for {USERNAME} ({role_name})...")
            
            # Create Folders
            for folder_name in folders_to_create:
                new_folder = VaultFolder(
                    folder_name=folder_name,
                    parent_path="/",
                    owner=USERNAME,
                    icon_color=None
                )
                session.add(new_folder)
            
            # Determine files for this user
            if is_admin:
                files_to_create = []
                for role_files in role_files_map.values():
                    files_to_create.extend(role_files)
                # Deduplicate based on filename to avoid errors
                unique_files = {}
                for f in files_to_create:
                    unique_files[f[0]] = f
                files_to_create = list(unique_files.values())
            else:
                # Strip _admin if the user is an admin of a specific department but doesn't get all access
                base_role = role_name.replace("_admin", "")
                files_to_create = role_files_map.get(base_role, [])
                
            for filename, doc_type, project_name in files_to_create:
                folder_path = f"/{project_name}"
                doc_id = str(uuid.uuid4())
                file_path = os.path.join(DATA_DIR, filename)
                
                content = f"Dummy content for {filename}\nGenerated automatically for UI testing."
                ext = filename.split('.')[-1].lower()
                
                import shutil
                if filename in ["15_9_F_1_C.las", "volve_production_data.csv", "img_0.jpg", "img_1.jpg"]:
                    raw_src = os.path.join("/app/data/raw", filename)
                    if filename.startswith("img_"):
                        raw_src = os.path.join("/app/data/raw/drone_images", filename)
                    if os.path.exists(raw_src):
                        shutil.copy(raw_src, file_path)
                    else:
                        print(f"Warning: {raw_src} not found, skipping real file copy.")
                else:
                    if ext == 'csv':
                        if 'production' in filename:
                            content = "Date,Well_ID,Oil_BBL,Water_BBL,Gas_MCF\n2025-01-01,W-101,4500,120,500\n2025-01-02,W-101,4480,125,490\n2025-01-03,W-101,4495,115,495\n2025-01-01,W-102,3200,80,300\n2025-01-02,W-102,3150,85,295\n2025-01-03,W-102,3180,82,298\n"
                        elif 'log' in filename:
                            content = "Depth_ft,Gamma_Ray,Resistivity,Density,Porosity\n5000,45.2,2.1,2.55,0.12\n5010,48.1,2.0,2.56,0.11\n5020,55.4,1.8,2.51,0.15\n5030,62.0,1.5,2.48,0.18\n5040,40.5,2.4,2.58,0.09\n5050,38.2,2.6,2.60,0.07\n"
                    elif ext == 'json':
                        content = '{\n  "sensor_id": "PUMP-204",\n  "location": "Safaniya Offshore",\n  "status": "Warning",\n  "telemetry": {\n    "vibration_mm_s": 12.4,\n    "temperature_c": 85.2,\n    "pressure_psi": 3200\n  },\n  "timestamp": "2025-06-15T08:30:00Z"\n}'
                    elif ext in ['md', 'txt', 'pdf', 'docx']:
                        title = filename.split('.')[0].replace('_', ' ').title()
                        content = f"# {title}\n\n## Overview\nThis document contains critical operational data and logs regarding the **{project_name}** project.\n\n## Key Findings\n- **Project**: {project_name}\n- **Document Type**: {doc_type}\n- **Date**: 2025-06-15\n\nAll systems are operating within nominal parameters. However, recent telemetry indicates a slight deviation in subsystem alpha that warrants further manual inspection during the next maintenance window.\n\n### Recommendations\n1. Schedule visual inspection of Well-102.\n2. Calibrate pressure sensors on the secondary manifold.\n3. Review recent seismic interpretations for fault-line proximity."
                    elif ext in ['png', 'jpg']:
                        # Just write a tiny valid 1x1 transparent PNG instead of text so the UI doesn't break trying to render an image
                        import base64
                        png_1x1 = b'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg=='
                        with open(file_path, "wb") as f:
                            f.write(base64.b64decode(png_1x1))
                        content = None
                    
                    if content is not None:
                        with open(file_path, "w") as f:
                            f.write(content)
                
                new_doc = Document(
                    doc_id=doc_id,
                    doc_type=doc_type,
                    department="custom",
                    project=project_name,
                    uploaded_by=USERNAME,
                    folder_path=folder_path,
                    source_path=file_path
                )
                session.add(new_doc)
            
        session.commit()
        print("Seeding complete.")
        
    except Exception as e:
        session.rollback()
        print(f"Error seeding database: {e}")
    finally:
        session.close()

if __name__ == "__main__":
    seed_db()
