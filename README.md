# 🌌 ORION: Cognitive Subsurface AI System

> **ORION** is an advanced, multimodal GenAI platform designed for the Oil & Gas industry. It leverages autonomous AI agents, Local LLMs, and multimodal reasoning to assist engineers in reservoir management, production optimization, and drilling operations.

![Orion Banner](frontend/public/banner.png)

---

## 🌟 Key Features

*   **🧠 Multi-Agent Risk Swarm**: Specialized AI agents (Reservoir, Drilling, Production, Maintenance) debate and investigate anomalies collaboratively.
*   **🌍 Mission Control (CesiumJS)**: 3D global map visualizing active wells, drilling sites, and live telemetry data using Cesium.
*   **🎙️ Voice Copilot**: Real-time voice interaction with the AI using local speech-to-text (**Faster Whisper**) and text-to-speech (**Piper TTS**).
*   **🧊 3D Asset Viewer**: WebGL-based visualization (React Three Fiber) of wellheads, ESPs, pipelines, and tanks with contextual AI analysis.
*   **📚 Personal Knowledge Vault**: Secure, role-based document RAG (Retrieval-Augmented Generation) using **ChromaDB**.
*   **🔐 Role-Based Access Control (RBAC)**: Secure access tailored for Exploration Geologists, Reservoir Engineers, HSE Officers, and Executives.

---

## 🏗️ Architecture

ORION is built with a modern, local-first AI stack:

### Frontend
*   **Framework**: Next.js 14 (App Router)
*   **Styling**: Pure CSS / CSS Modules / Framer Motion for premium, glassmorphic UI.
*   **3D & Mapping**: CesiumJS (Geospatial), React Three Fiber (Asset Viewer)

### Backend
*   **API Framework**: FastAPI (Python)
*   **AI Models**: Local inference via **Ollama** (Llama-3.1, LLaVA for vision).
*   **Vector Database**: ChromaDB
*   **Relational Database**: PostgreSQL
*   **Speech**: Faster Whisper (STT) & Piper TTS (TTS)

---

## 🚀 Getting Started

### Prerequisites
*   [Docker Desktop](https://www.docker.com/) (with WSL2 backend on Windows)
*   Node.js 18+ (for local frontend development)

### Running with Docker Compose

1. **Clone the repository**:
   ```bash
   git clone https://github.com/haashid/ORION.git
   cd ORION
   ```

2. **Start the backend infrastructure**:
   ```bash
   docker compose up -d --build
   ```
   This spins up:
   *   `orion-backend` (FastAPI)
   *   `orion-postgres` (Database)
   *   `orion-chromadb` (Vector Store)
   *   `orion-ollama` (Local LLM Server)

3. **Pull Local Models (First-time setup)**:
   ```bash
   docker exec -it orion-ollama ollama pull llama-3.1-8b-instant
   # (Optional) pull other models if needed
   ```

4. **Start the Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. **Access the Application**:
   Navigate to `http://localhost:3000` in your browser. 
   *Default Admin login: `orion_admin` / `orion_admin_pass`*

---

## 📂 Project Structure

```text
ORION/
├── backend/            # FastAPI backend, Agents, DB models, AI logic
├── frontend/           # Next.js frontend, UI components, Cesium/Three.js
├── ingestion/          # Data pipelines for LAS files, Production CSVs, PDFs
├── data/               # Raw and processed datasets (Volve Field data)
└── docker-compose.yml  # Infrastructure orchestration
```

## ⚠️ Known Limitations
- **Material Balance**: The material balance engine currently yields a pipeline placeholder status (`running_material_balance: done`) based on the production dataset used for Arps decline fitting. A dedicated OOIP (Original Oil In Place) solver is on the roadmap and is not yet implemented.
- **Agent Roles**: While the RBAC architecture supports 7 role-based agent configurations, currently only 2 agents (Production Engineer, Administrator) are fully wired and functional. The rest serve as architectural proofs.
- **Hardware constraints**: When running completely locally, cold-swapping between the English (`qwen2.5-coder:7b`) and Arabic (`aya:8b`) models on limited RAM hardware can introduce a ~1-minute latency. Use `ORION_DEMO_MODE=1` to pre-load both models if enough VRAM is available.

---

## 📜 License
This project is proprietary and confidential. Unauthorized copying, distribution, or use is strictly prohibited.
