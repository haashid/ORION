<div align="center">
  <img src="https://via.placeholder.com/150/0f172a/6366f1?text=ORION" alt="ORION Logo" width="120" height="120" style="border-radius: 20px;" />
  <h1 align="center">ORION</h1>
  <p align="center"><strong>Engineering Decision Intelligence & Copilot for Energy Assets</strong></p>
  
  <p align="center">
    <a href="#features">Features</a> •
    <a href="#architecture">Architecture</a> •
    <a href="#quickstart">Quickstart</a> •
    <a href="#tech-stack">Tech Stack</a>
  </p>
</div>

---

## 🌌 Overview

**ORION** is an advanced, hardware-aware agentic intelligence platform designed for reservoir engineers, production engineers, and asset managers. Built to operate securely with sensitive enterprise data, ORION combines **Agentic Retrieval-Augmented Generation (RAG)**, **Physics-Aware Reasoning**, and a **Voice Copilot** to investigate declining production, search enterprise vault documents, and provide real-time spatial context.

It runs locally with local LLMs (Llama 3 8B Instruct / Aya 8B) to ensure **zero data exfiltration**.

---

## ✨ Core Capabilities

### 🔬 Agentic Investigation Mode
A multi-step reasoning pipeline that performs automated root-cause analysis:
- Identifies the engineering domain.
- Retrieves well logs, production history, and drone findings.
- Runs physics validations to prevent LLM hallucinations (P10/P50/P90 calculations).
- Saves engineering insights as persistent "Lessons Learned" to the Enterprise Knowledge Vault (EKV).

### 🎤 Voice Copilot (Bilingual)
Push-to-talk capability with offline Speech-to-Text and Text-to-Speech:
- Supports English and Arabic (`ORION_DEMO_MODE` configurable).
- Fast cold-swap detection and warnings when moving between language models.
- Powered by `faster-whisper` (STT) and `piper-tts` (TTS).

### 🌍 Mission Control (CesiumJS)
Spatial awareness for engineering assets:
- Interactive 3D globe rendering production assets.
- Real-time status tags for drone findings (e.g., *flare stack anomalies*, *corrosion*).
- Auto-fly-to behavior when interacting with specific wells in the copilot.

### 🛡️ Role-Based Access Control (RBAC)
7 distinct engineering roles with precise data segregation:
- Reservoir, Drilling, Production, Maintenance Engineers, HSE Officers, Asset Managers, and Executives.
- JWT-authenticated secure endpoints.

---

## 🏗️ Architecture & Tech Stack

**ORION** is fully containerized and consists of four main services:

1. **Frontend (`orion-frontend`)**: Next.js 14, React, Recharts, CesiumJS.
2. **Backend (`orion-backend`)**: FastAPI, SQLAlchemy, LangChain, FAISS / ChromaDB, `faster-whisper`.
3. **Database (`orion-postgres`)**: PostgreSQL + pgvector for structured telemetry and RBAC.
4. **Vector Store (`orion-chromadb`)**: ChromaDB for unstructured enterprise documents.
5. **Local LLM (`orion-ollama`)**: Ollama serving Llama 3 8B and Aya 8B.

---

## 🚀 Quickstart

### Prerequisites
- Docker and Docker Compose (v2)
- NVIDIA GPU (4GB+ VRAM recommended for Ollama and Whisper)
- Node.js 18+ (for local frontend development)

### 1. Clone the repository
```bash
git clone https://github.com/haashid/ORION.git
cd ORION
```

### 2. Configure Environment
Create a `.env` file in the root directory:
```env
POSTGRES_USER=orion
POSTGRES_PASSWORD=orion_secret
POSTGRES_DB=orion
JWT_SECRET=super_secret_jwt_key
ORION_DEMO_MODE=1
```

### 3. Start the Stack
```bash
docker-compose up -d --build
```
This will:
- Boot up Postgres, ChromaDB, and Ollama.
- Pull the necessary Llama 3 and Aya models.
- Automatically ingest the sample **Equinor Volve Field** data (LAS logs, production CSVs).
- Start the FastAPI backend and Next.js frontend.

### 4. Access the Application
- **Command Center UI**: [http://localhost:3000](http://localhost:3000)
- **API Documentation**: [http://localhost:8080/docs](http://localhost:8080/docs)

---

## 📊 Dataset: Equinor Volve
ORION is seeded with open-source data from the Equinor Volve Field, including:
- Daily Production Rates (Oil, Gas, Water Cut).
- Well Logs (LAS format).
- Synthesized drone findings and unstructured PDF well reports.

---

<div align="center">
  <p>Built with 🩵 by the Antigravity Team.</p>
</div>
