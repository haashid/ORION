import os
import torch
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
from backend.db.session import get_session
from backend.db.models import DroneFinding
from ingestion.embed_and_store import embed_and_index

FINDING_LABELS = ["corrosion", "leak_indicator", "normal_equipment_condition", "flare_stack_anomaly"]

def get_vision_model():
    print("Loading openai/clip-vit-base-patch32 on CPU...")
    model_id = "openai/clip-vit-base-patch32"
    model = CLIPModel.from_pretrained(model_id).to("cpu")
    processor = CLIPProcessor.from_pretrained(model_id)
    return model, processor

def process_image(image_path, well_or_asset_id, model_tuple):
    model, processor = model_tuple
    
    try:
        image = Image.open(image_path)
    except Exception as e:
        print(f"Error opening image {image_path}: {e}")
        return None

    inputs = processor(text=FINDING_LABELS, images=image, return_tensors="pt", padding=True)
    
    with torch.no_grad():
        outputs = model(**inputs)
        logits_per_image = outputs.logits_per_image # this is the image-text similarity score
        probs = logits_per_image.softmax(dim=1) # we can take the softmax to get the label probabilities
        
    best_idx = probs.argmax().item()
    best_label = FINDING_LABELS[best_idx]
    best_confidence = probs[0, best_idx].item()
    
    return {
        "well_or_asset_id": well_or_asset_id,
        "finding_type": best_label,
        "confidence": best_confidence,
        "image_ref": image_path
    }

def finding_to_text(finding):
    return (f"Drone inspection finding: {finding['finding_type']} detected at "
            f"{finding['well_or_asset_id']} (confidence {finding['confidence']:.2f}).")

def main():
    model_tuple = get_vision_model()
    
    # Map subset images to our known wells (since EPRI has no oil wells)
    # E.g. img_0 -> 15/9-F-4, img_1 -> 15/9-F-5, etc.
    image_dir = "data/raw/drone_images"
    wells = ["15/9-F-4", "15/9-F-5", "15/9-F-1 C", "15/9-F-9 A", "15/9-F-4"]
    
    session = get_session()
    
    if not os.path.exists(image_dir):
        print("No drone images found.")
        return
        
    images = [f for f in os.listdir(image_dir) if f.endswith('.jpg')]
    
    for i, img_name in enumerate(images):
        well_id = wells[i % len(wells)]
        image_path = os.path.join(image_dir, img_name)
        
        finding = process_image(image_path, well_id, model_tuple)
        if finding:
            print(f"Detected: {finding}")
            # Write to PostgreSQL
            db_finding = DroneFinding(
                well_or_asset_id=finding["well_or_asset_id"],
                finding_type=finding["finding_type"],
                confidence=finding["confidence"],
                image_ref=finding["image_ref"]
            )
            session.add(db_finding)
            session.commit()
            
            # Write to ChromaDB
            text_desc = finding_to_text(finding)
            doc_id = f"drone_finding_{db_finding.finding_id}"
            
            # Using same metadata shape as EKV
            metadata = {
                "doc_id": doc_id,
                "department": "hse",
                "project": "drone_inspection",
                "well_id": well_id,
                "doc_type": "drone_findings",
                "folder_path": f"hse/inspections/{well_id}",
                "chunk_index": 0
            }
            embed_and_index(doc_id, text_desc, metadata=metadata)
            
    print("Drone image ingestion complete.")

if __name__ == "__main__":
    main()
