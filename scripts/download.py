import os
from huggingface_hub import snapshot_download

print("Downloading with hf_transfer...")
snapshot_download(
    repo_id='humain-ai/ALLaM-7B-Instruct-preview', 
    local_dir='data/models/allam',
    local_dir_use_symlinks=False,
    max_workers=8
)
print("Download complete!")
