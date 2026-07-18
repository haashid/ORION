import os
import shutil
from PIL import Image

# Directories
artifact_dir = r"C:\Users\user\.gemini\antigravity-ide\brain\8217db9e-b636-4593-93a3-0de49aed826e"
public_assets_dir = r"c:\Users\user\.gemini\antigravity-ide\scratch\aramco\orion\frontend\public\assets"
public_dir = r"c:\Users\user\.gemini\antigravity-ide\scratch\aramco\orion\frontend\app" # wait, favicon goes to app/favicon.ico in next.js, or public/favicon.ico? It's typically app/favicon.ico for app router or public/favicon.ico. Let's put it in frontend/public/favicon.ico as per plan or check what's there. Actually, I will put it in public/favicon.ico and app/favicon.ico.

os.makedirs(public_assets_dir, exist_ok=True)

# File mappings
files_to_process = {
    "hero_strata_bg_1784181499326.png": {"dest": os.path.join(public_assets_dir, "hero-strata-bg.png"), "action": "copy"},
    "marker_wellhead_1784181509134.png": {"dest": os.path.join(public_assets_dir, "marker-wellhead.png"), "action": "transparent"},
    "marker_corrosion_1784181519331.png": {"dest": os.path.join(public_assets_dir, "marker-corrosion.png"), "action": "transparent"},
    "marker_flare_1784181529746.png": {"dest": os.path.join(public_assets_dir, "marker-flare.png"), "action": "transparent"},
    "loading_trace_1784181539794.png": {"dest": os.path.join(public_assets_dir, "loading-trace.png"), "action": "transparent"},
    "favicon_monogram_1784181548881.png": {"dest": r"c:\Users\user\.gemini\antigravity-ide\scratch\aramco\orion\frontend\public\favicon.ico", "action": "favicon"},
}

def make_transparent(src, dest):
    print(f"Processing {src} -> {dest}")
    img = Image.open(src).convert("RGBA")
    data = img.getdata()
    new_data = []
    for item in data:
        luminosity = int(0.299*item[0] + 0.587*item[1] + 0.114*item[2])
        new_data.append((255, 255, 255, luminosity))
    img.putdata(new_data)
    img.save(dest, "PNG")

def make_favicon(src, dest):
    print(f"Processing favicon {src} -> {dest}")
    img = Image.open(src).convert("RGBA")
    data = img.getdata()
    new_data = []
    for item in data:
        luminosity = int(0.299*item[0] + 0.587*item[1] + 0.114*item[2])
        new_data.append((255, 255, 255, luminosity))
    img.putdata(new_data)
    img = img.resize((32, 32), Image.Resampling.LANCZOS)
    img.save(dest, format="ICO", sizes=[(32, 32)])

for src_name, config in files_to_process.items():
    src_path = os.path.join(artifact_dir, src_name)
    if not os.path.exists(src_path):
        print(f"Warning: {src_path} does not exist.")
        continue
    
    action = config["action"]
    dest_path = config["dest"]
    
    if action == "copy":
        print(f"Copying {src_path} -> {dest_path}")
        shutil.copy2(src_path, dest_path)
    elif action == "transparent":
        make_transparent(src_path, dest_path)
    elif action == "favicon":
        make_favicon(src_path, dest_path)
        shutil.copy2(dest_path, r"c:\Users\user\.gemini\antigravity-ide\scratch\aramco\orion\frontend\app\favicon.ico")

print("Done processing images.")
