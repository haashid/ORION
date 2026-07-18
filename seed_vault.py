import os
import uuid
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from backend.db.models import Document, VaultFolder, Base

# Set up DB connection
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/orion")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# User and data path
USERNAME = "demo"
DATA_DIR = os.path.join("data", "documents", USERNAME)

# Ensure data dir exists
os.makedirs(DATA_DIR, exist_ok=True)

folders_to_create = ["Volve Field Project", "Ghawar Expansion", "Safaniya Offshore"]

files_to_create = [
    # Structured
    ("well_logs.csv", "well_log", "Volve Field Project"),
    ("production_data.sql", "structured_data", "Ghawar Expansion"),
    # Semi-structured
    ("sensor_telemetry.json", "telemetry", "Safaniya Offshore"),
    ("config.xml", "configuration", "Volve Field Project"),
    # Unstructured
    ("drilling_report_2025.pdf", "daily_drilling_report", "Ghawar Expansion"),
    ("email_thread.eml", "communication", "Safaniya Offshore"),
    # Images
    ("equipment_inspection.jpg", "inspection_image", "Volve Field Project"),
    ("satellite_survey.png", "satellite_image", "Ghawar Expansion"),
    # Videos
    ("drone_flyover.mp4", "drone_video", "Safaniya Offshore"),
    ("cctv_rig_feed.avi", "cctv_video", "Volve Field Project"),
    # Time Series
    ("pressure_test.las", "well_log", "Ghawar Expansion"),
    ("temperature_series.pt", "time_series", "Safaniya Offshore"),
    # 3D/CAD
    ("rig_digital_twin.obj", "3d_model", "Volve Field Project"),
    ("piping_layout.dwg", "cad_drawing", "Ghawar Expansion"),
    # Geospatial
    ("terrain_map.geojson", "geospatial", "Safaniya Offshore"),
    ("lease_boundary.shp", "geospatial", "Volve Field Project"),
]

def seed_db():
    session = SessionLocal()
    try:
        # 1. Create folders
        print("Creating folders...")
        for folder_name in folders_to_create:
            # Check if exists
            existing = session.query(VaultFolder).filter_by(folder_name=folder_name, parent_path="/", owner=USERNAME).first()
            if not existing:
                new_folder = VaultFolder(
                    folder_name=folder_name,
                    parent_path="/",
                    owner=USERNAME,
                    icon_color=None
                )
                session.add(new_folder)
        session.commit()

        # 2. Create files
        print("Creating dummy files and document entries...")
        for filename, doc_type, project_name in files_to_create:
            # Path should be /Project Name
            folder_path = f"/{project_name}"
            
            # Check if file exists in DB
            existing_doc = session.query(Document).filter_by(name=filename, uploaded_by=USERNAME).first()
            if not existing_doc:
                doc_id = str(uuid.uuid4())
                
                # Write dummy file to disk
                file_path = os.path.join(DATA_DIR, filename)
                with open(file_path, "w") as f:
                    f.write(f"Dummy content for {filename}\nGenerated automatically for UI testing.")
                
                # Create DB entry
                new_doc = Document(
                    doc_id=doc_id,
                    name=filename,
                    doc_type=doc_type,
                    department="custom",
                    project=project_name,
                    uploaded_by=USERNAME,
                    folder_path=folder_path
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
