import os
import csv
import json
from PIL import Image, ImageDraw, ImageFont

USERS = [
    "orion_admin",
    "exploration_geologist_admin", "exploration_geologist_user",
    "reservoir_engineer_admin", "reservoir_engineer_user",
    "drilling_engineer_admin", "drilling_engineer_user",
    "production_engineer_admin", "production_engineer_user",
    "maintenance_engineer_admin", "maintenance_engineer_user",
    "hse_officer_admin", "hse_officer_user",
    "asset_manager_admin", "asset_manager_user"
]

def generate_documents():
    base_docs_dir = "data/documents"
    
    for user in USERS:
        docs_dir = os.path.join(base_docs_dir, user)
        os.makedirs(docs_dir, exist_ok=True)
        
        # 1. Seismic Data (CSV)
        with open(f"{docs_dir}/seismic_data.csv", "w", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(["time_ms", "amplitude", "trace_id"])
            writer.writerows([[i, (i % 10) * 1.5, 101] for i in range(100)])
            
        # 2. Well Log Data (JSON)
        well_log = {
            "well_id": "15/9-F-4",
            "depth_m": [1000, 1010, 1020, 1030],
            "porosity": [0.12, 0.15, 0.14, 0.11],
            "permeability_md": [50, 65, 60, 45]
        }
        with open(f"{docs_dir}/well_log.json", "w") as f:
            json.dump(well_log, f, indent=2)
            
        # 3. Daily Drilling Report (TXT)
        with open(f"{docs_dir}/daily_drilling_report.txt", "w") as f:
            f.write(f"Date: 2026-07-17\nWell: 15/9-F-5\nStatus: Drilling ahead at 1050m. No HSE incidents. Mud weight 1.2 SG.\nUser: {user}")
            
        # 4. Production History (CSV)
        with open(f"{docs_dir}/production_history.csv", "w", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(["date", "well", "oil_bbl", "gas_m3", "water_bbl"])
            writer.writerows([
                ["2026-07-01", "15/9-F-11", 2000, 50000, 500],
                ["2026-07-02", "15/9-F-11", 1950, 48000, 520],
            ])
            
        # 5. HSE Incident Report (Markdown)
        with open(f"{docs_dir}/hse_incident_001.md", "w") as f:
            f.write(f"# HSE Incident Report 001\n\n**Severity:** Low\n**Description:** Minor slip on rig floor. No injuries reported. Action taken: Cleaned area and applied non-slip coating.\n**Reported By:** {user}")

        # 6. Equipment Specs (TXT)
        with open(f"{docs_dir}/pump_specs.txt", "w") as f:
            f.write("Equipment: Centrifugal Pump XYZ\nMax Flow: 1500 gpm\nMax Pressure: 300 psi\nMaintenance Interval: 6 months")

        # 7. Image - Seismic Section (PNG)
        img_seismic = Image.new('RGB', (400, 200), color=(50, 50, 100))
        draw = ImageDraw.Draw(img_seismic)
        draw.line((0, 100, 400, 100), fill=(255, 255, 255), width=2)
        for i in range(0, 400, 20):
            draw.line((i, 80, i, 120), fill=(200, 200, 200), width=1)
        img_seismic.save(f"{docs_dir}/seismic_section.png")

        # 8. Image - Wellhead Schematic (PNG)
        img_wellhead = Image.new('RGB', (200, 400), color=(200, 200, 200))
        draw = ImageDraw.Draw(img_wellhead)
        draw.rectangle((80, 50, 120, 350), fill=(100, 100, 100)) # Pipe
        draw.rectangle((50, 200, 150, 220), fill=(255, 0, 0)) # Valve
        img_wellhead.save(f"{docs_dir}/wellhead_schematic.png")

        # 9. Image - Corrosion Anomaly (PNG)
        img_corrosion = Image.new('RGB', (224, 224), color=(150, 150, 140))
        draw = ImageDraw.Draw(img_corrosion)
        draw.ellipse((50, 50, 120, 100), fill=(180, 100, 50)) # Rust spot
        draw.ellipse((100, 120, 160, 180), fill=(170, 90, 40)) # Rust spot
        img_corrosion.save(f"{docs_dir}/corrosion_anomaly.png")

        # 10. Core Sample Analysis (CSV)
        with open(f"{docs_dir}/core_analysis.csv", "w", newline="") as f:
            writer = csv.writer(f)
            writer.writerow(["sample_id", "depth", "lithology", "oil_saturation"])
            writer.writerows([
                ["C-01", 1015, "Sandstone", 0.65],
                ["C-02", 1018, "Shale", 0.05],
            ])

    print(f"Successfully generated 10 sample documents per user in '{base_docs_dir}/' directory.")

if __name__ == "__main__":
    generate_documents()
