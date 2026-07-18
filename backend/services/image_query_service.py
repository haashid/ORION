import time
import logging
from PIL import Image
import torch
from transformers import CLIPProcessor, CLIPModel
import io

log = logging.getLogger(__name__)

# Lazy initialization
_clip_model = None
_clip_processor = None

FINDING_LABELS = ["corrosion", "leak_indicator", "normal_equipment_condition", "flare_stack_anomaly"]

def get_vision_model():
    global _clip_model, _clip_processor
    if _clip_model is None or _clip_processor is None:
        device = "cuda" if torch.cuda.is_available() else "cpu"
        log.info(f"Lazy loading openai/clip-vit-base-patch32 on {device.upper()}...")
        model_id = "openai/clip-vit-base-patch32"
        _clip_model = CLIPModel.from_pretrained(model_id).to(device)
        _clip_processor = CLIPProcessor.from_pretrained(model_id)
    return _clip_model, _clip_processor

def process_query_image(image_bytes: bytes) -> str:
    """
    Runs the provided image through the CLIP-on-CPU pipeline.
    Returns a plain text description of the findings to be injected into the LLM context.
    """
    start_time = time.time()
    model, processor = get_vision_model()
    
    try:
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        # CLIP requires at least a few pixels; ensure minimum viable size
        if image.width < 10 or image.height < 10:
            image = image.resize((224, 224), Image.NEAREST)
    except Exception as e:
        log.error(f"Error opening uploaded image: {e}")
        return "Uploaded image could not be processed."

    device = "cuda" if torch.cuda.is_available() else "cpu"
    inputs = processor(text=FINDING_LABELS, images=image, return_tensors="pt", padding=True).to(device)
    
    with torch.no_grad():
        outputs = model(**inputs)
        logits_per_image = outputs.logits_per_image
        probs = logits_per_image.softmax(dim=1)
        
    if device == "cuda":
        torch.cuda.empty_cache()
        
    best_idx = probs.argmax().item()
    best_label = FINDING_LABELS[best_idx]
    best_confidence = probs[0, best_idx].item()
    
    latency = time.time() - start_time
    log.info(f"Image query processed in {latency:.2f}s: {best_label} ({best_confidence:.2f})")
    
    return f"[Uploaded Image Finding]: The provided image shows evidence of '{best_label}' with confidence {best_confidence:.2f}."
