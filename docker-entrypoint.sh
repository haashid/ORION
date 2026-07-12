#!/bin/bash
set -e

echo "=== ORION Backend Entrypoint ==="

# Generate Volve CSV if it doesn't exist yet
if [ ! -f /app/data/raw/volve_production_data.csv ]; then
    echo "Warning: /app/data/raw/volve_production_data.csv not found. Please mount real Kaggle dataset."
fi

# Run LAS file generation + ingestion (idempotent)
echo "Running LAS ingestion..."
python -m ingestion.parse_las || echo "LAS ingestion skipped (non-fatal)"

# Run production ingestion (idempotent)
echo "Running production ingestion..."
python -m ingestion.parse_production || echo "Production ingestion skipped (non-fatal)"

# Start FastAPI (migrate_seed runs on startup event)
echo "Starting uvicorn on port 8080..."
exec uvicorn backend.main:app \
    --host 0.0.0.0 \
    --port 8080 \
    --log-level info \
    --no-access-log
