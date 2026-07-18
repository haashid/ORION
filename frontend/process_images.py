from PIL import Image
import sys
import glob

def make_black_transparent(img_path, out_path, is_marker=False):
    try:
        img = Image.open(img_path).convert("RGBA")
        data = img.getdata()
        
        new_data = []
        for item in data:
            # item is (R, G, B, A)
            # If the pixel is dark, make it transparent
            # Calculate brightness
            brightness = sum(item[:3]) / 3
            if brightness < 30: # threshold for black
                new_data.append((0, 0, 0, 0))
            else:
                # keep original color (white or teal) but adjust alpha based on brightness
                new_data.append(item)
                
        img.putdata(new_data)
        
        if out_path.endswith('.ico'):
            # Resize for favicon
            img = img.resize((32, 32))
            img.save(out_path, format='ICO')
        else:
            img.save(out_path, "PNG")
        print(f"Processed {img_path} -> {out_path}")
    except Exception as e:
        print(f"Error processing {img_path}: {e}")

if __name__ == "__main__":
    artifact_dir = sys.argv[1]
    out_dir = sys.argv[2]
    
    # Process hero (just copy it)
    import shutil
    hero_files = glob.glob(f"{artifact_dir}/hero_strata_bg_*.png")
    if hero_files:
        shutil.copy(hero_files[-1], f"{out_dir}/hero-strata-bg.png")
        print(f"Copied hero: {hero_files[-1]} -> {out_dir}/hero-strata-bg.png")
        
    # Process markers
    for marker_type in ["wellhead", "corrosion", "flare"]:
        files = glob.glob(f"{artifact_dir}/marker_{marker_type}_*.png")
        if files:
            make_black_transparent(files[-1], f"{out_dir}/marker-{marker_type}.png", is_marker=True)
            
    # Process loading trace
    trace_files = glob.glob(f"{artifact_dir}/loading_trace_*.png")
    if trace_files:
        make_black_transparent(trace_files[-1], f"{out_dir}/loading-trace.png")
        
    # Process favicon
    favicon_files = glob.glob(f"{artifact_dir}/app_favicon_*.png")
    if favicon_files:
        make_black_transparent(favicon_files[-1], f"{out_dir}/favicon.ico")

