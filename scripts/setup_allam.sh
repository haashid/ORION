#!/bin/bash
# scripts/setup_allam.sh
# Automates the Hugging Face download, GGUF conversion, and Ollama registration for ALLaM-7B-Instruct

set -e

echo "=== ALLaM-7B-Instruct Setup ==="

if [ -z "$HF_TOKEN" ]; then
    echo "ERROR: HF_TOKEN environment variable is not set."
    echo "Please set it with: export HF_TOKEN=your_token"
    echo "Make sure you have accepted the license at https://huggingface.co/humain-ai/ALLaM-7B-Instruct-preview"
    exit 1
fi

# Define paths
WORK_DIR=$(pwd)/data/models/allam
mkdir -p "$WORK_DIR"
cd "$WORK_DIR"

echo "[1/4] Downloading safetensors from Hugging Face..."
pip install huggingface_hub hf_transfer > /dev/null

export HF_HUB_ENABLE_HF_TRANSFER=1
python3 -c "
import os
from huggingface_hub import snapshot_download
snapshot_download(
    repo_id='humain-ai/ALLaM-7B-Instruct-preview',
    local_dir='.',
    local_dir_use_symlinks=False,
    resume_download=True
)
"

echo "[2/4] Cloning and building llama.cpp..."
cd ../
# Start fresh to avoid corrupted empty directories
rm -rf llama.cpp
git clone https://github.com/ggerganov/llama.cpp.git
cd llama.cpp
cmake -B build
cmake --build build --config Release -j 4

echo "[3/4] Converting and Quantizing to GGUF..."
# Ensure dependencies for conversion script are installed (it's now requirements.txt or requirements/requirements-convert_hf_to_gguf.txt)
if [ -f "requirements.txt" ]; then
    pip install -r requirements.txt > /dev/null
elif [ -f "requirements/requirements-convert_hf_to_gguf.txt" ]; then
    pip install -r requirements/requirements-convert_hf_to_gguf.txt > /dev/null
fi

# Convert to FP16 GGUF
if [ ! -f "$WORK_DIR/allam-7b-instruct-f16.gguf" ]; then
    python3 convert_hf_to_gguf.py "$WORK_DIR" --outfile "$WORK_DIR/allam-7b-instruct-f16.gguf" --outtype f16
fi

# Quantize to Q4_K_M
if [ ! -f "$WORK_DIR/allam-7b-instruct-q4_k_m.gguf" ]; then
    ./build/bin/llama-quantize "$WORK_DIR/allam-7b-instruct-f16.gguf" "$WORK_DIR/allam-7b-instruct-q4_k_m.gguf" q4_k_m
fi

echo "[4/4] Creating Ollama model..."
cd ../../../
docker compose exec -T ollama ollama create allam-7b-instruct -f scripts/ALLaM-7B.Modelfile

echo "✅ ALLaM-7B-Instruct setup complete!"
