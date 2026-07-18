"use client";
/**
 * 3D Asset Viewer — /viewer/[wellId]
 * Uses React Three Fiber (Three.js) to render a lightweight illustrative
 * 3D scene of well assets: wellhead, pump, pipeline, tank.
 *
 * This is an ILLUSTRATIVE visualization aid using primitive geometry only
 * (no GLTF/CAD files). Full CAD-level rendering is listed as a future enhancement.
 *
 * Controls: OrbitControls (rotate, zoom, pan)
 * AI Panel: Shows AI description of each selected asset
 */
import React, { useState, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";

const ThreeScene = dynamic(() => import("./ThreeScene"), { ssr: false });

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";


// ── Asset descriptions for AI panel ───────────────────────────────────────────
const ASSET_DESCRIPTIONS: Record<string, { title: string; desc: string; specs: string[] }> = {
  wellhead: {
    title: "Wellhead / Xmas Tree",
    desc: "Surface pressure control assembly at the top of the well casing. Controls flow from the reservoir to the surface production facilities.",
    specs: ["Max WHP: 3,500 psi", "Temp rating: 200°F", "Material: AISI 4130 alloy steel"],
  },
  pump: {
    title: "Electrical Submersible Pump (ESP)",
    desc: "Artificial lift system providing mechanical energy to reservoir fluids. Rotating blades generate centrifugal force to lift production fluid.",
    specs: ["Power: 75 kW", "Freq: 50 Hz", "Stages: 120", "Rate: 2,000 bbl/d"],
  },
  pipeline: {
    title: "Production Pipeline",
    desc: "Carbon steel flow line transporting produced fluids between wellheads and surface processing facilities.",
    specs: ["OD: 6\"", "Wall: 0.432\"", "MAOP: 1,440 psi", "Material: API 5L X65"],
  },
  tank: {
    title: "Storage Tank",
    desc: "Atmospheric pressure vessel for temporary storage of crude oil prior to export or processing. Fitted with floating roof for vapor emission control.",
    specs: ["Capacity: 10,000 bbl", "Design: API 650", "Material: A36 Carbon Steel"],
  },
};

// ── Main page ──────────────────────────────────────────────────────────────────
export default function AssetViewerPage({ params }: { params: { wellId: string } }) {
  const wellId = decodeURIComponent(params.wellId);
  const [token, setToken] = useState<string>("");
  const [role, setRole] = useState<string>("");
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string>("");
  const [loadingAI, setLoadingAI] = useState(false);

  useEffect(() => {
    setToken(localStorage.getItem("orion_token") || "");
    setRole(localStorage.getItem("orion_role") || "reservoir_engineer");
  }, []);

  const selectAsset = useCallback(async (assetType: string) => {
    setSelectedAsset(assetType);
    if (!token) return;
    setLoadingAI(true);
    setAiExplanation("");
    try {
      const fd = new FormData();
      fd.append("question", `Provide a brief engineering status summary for the ${assetType} on well ${wellId} based on available production and maintenance data.`);
      fd.append("well_id", wellId);
      const resp = await fetch(`${API_BASE}/api/v1/ask`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const data = await resp.json();
      setAiExplanation(data.answer_text || "No maintenance data yet for this asset.");
    } catch (err: any) {
      setAiExplanation("AI analysis unavailable. No data or server error.");
    } finally {
      setLoadingAI(false);
    }
  }, [token, wellId]);

  const assetInfo = selectedAsset ? ASSET_DESCRIPTIONS[selectedAsset] : null;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "radial-gradient(circle at center, var(--orion-bg-app) 0%, var(--orion-slate) 100%)", fontFamily: "var(--orion-font-sans)" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{
          padding: "16px 24px", borderBottom: "1px solid var(--orion-border)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "var(--orion-bg-header)", backdropFilter: "blur(16px)",
        }}>
          <div>
            <div style={{ fontSize: 10, color: "var(--orion-indigo-light)", letterSpacing: "0.12em", fontWeight: 700, marginBottom: 4 }}>
              3D ASSET VIEWER
            </div>
            <h1 style={{ margin: 0, fontSize: 18, color: "var(--orion-text-primary)", fontWeight: 700, fontFamily: "var(--orion-font-display)" }}>
              Well {wellId}
            </h1>
          </div>
          <a href="/dashboard/reservoir" style={{
            fontSize: 12, color: "var(--orion-text-primary)", textDecoration: "none",
            padding: "6px 12px", border: "1px solid var(--orion-border)", borderRadius: 6,
            fontWeight: 600, background: "var(--orion-bg-input)",
          }}>
            ← Back to Dashboard
          </a>
        </div>

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }} className="viewer-toolbar">
          {/* 3D Canvas */}
          <div style={{ flex: 1, position: "relative" }}>
            <ThreeScene selectedAsset={selectedAsset} onSelect={selectAsset} />

            {/* Illustrative caption */}
            <div style={{
              position: "absolute", bottom: 20, right: 24,
              color: "var(--orion-text-muted)", fontSize: 10, letterSpacing: "0.05em"
            }}>
              * Illustrative representation
            </div>

            {/* Click hint */}
            {!selectedAsset && (
              <div style={{
                position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)",
                background: "var(--orion-bg-panel)", backdropFilter: "blur(12px)",
                border: "1px solid var(--orion-border)", borderRadius: 8,
                padding: "8px 16px", color: "var(--orion-text-muted)", fontSize: 12,
              }}>
                Click any asset to select it and get AI analysis
              </div>
            )}
          </div>

          {/* AI Description Panel */}
          <div style={{
            width: 340, borderLeft: "1px solid var(--orion-border)",
            background: "var(--orion-bg-panel)", overflowY: "auto",
            display: "flex", flexDirection: "column",
          }}>
            {/* Asset tabs */}
            <div style={{ padding: "16px", borderBottom: "1px solid var(--orion-border)" }}>
              <div style={{ fontSize: 11, color: "var(--orion-text-muted)", letterSpacing: "0.1em", fontWeight: 600, marginBottom: 10 }}>
                ASSETS
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {Object.entries(ASSET_DESCRIPTIONS).map(([key, info]) => (
                  <button key={key} onClick={() => selectAsset(key)}
                    style={{
                      textAlign: "left", padding: "8px 10px", borderRadius: 7,
                      border: "1px solid",
                      borderColor: selectedAsset === key ? "var(--orion-indigo-border)" : "var(--orion-border-light)",
                      background: selectedAsset === key ? "var(--orion-indigo-dim)" : "transparent",
                      color: selectedAsset === key ? "var(--orion-indigo-light)" : "var(--orion-text-secondary)",
                      cursor: "pointer", fontSize: 13, transition: "all 0.15s",
                    }}
                  >
                    {info.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Asset info */}
            {assetInfo && (
              <div style={{ padding: 16, flex: 1 }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "var(--orion-text-primary)", fontWeight: 700 }}>
                  {assetInfo.title}
                </h3>
                <p style={{ fontSize: 13, color: "var(--orion-text-secondary)", lineHeight: 1.6, margin: "0 0 14px" }}>
                  {assetInfo.desc}
                </p>

                {/* Specs */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 10, color: "var(--orion-indigo-light)", letterSpacing: "0.1em", marginBottom: 8 }}>
                    SPECIFICATIONS
                  </div>
                  {assetInfo.specs.map((s, i) => (
                    <div key={i} style={{ fontSize: 12, color: "var(--orion-text-muted)", padding: "3px 0",
                      borderBottom: "1px solid var(--orion-border-light)" }}>
                      {s}
                    </div>
                  ))}
                </div>

                {/* AI Explanation */}
                <div>
                  <div style={{ fontSize: 10, color: "var(--orion-indigo-light)", letterSpacing: "0.1em", marginBottom: 8,
                    display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>ORION AI ANALYSIS</span>
                    {loadingAI && (
                      <span style={{ fontSize: 10, color: "var(--orion-text-muted)", animation: "pulse 1.5s infinite" }}>
                        Thinking…
                      </span>
                    )}
                  </div>
                  {aiExplanation ? (
                    <div style={{ fontSize: 12, color: "var(--orion-text-secondary)", lineHeight: 1.65,
                      background: "var(--orion-indigo-dim)", borderRadius: 8,
                      border: "1px solid var(--orion-indigo-border)", padding: 12 }}>
                      {aiExplanation}
                    </div>
                  ) : !loadingAI ? (
                    <div style={{ fontSize: 12, color: "var(--orion-text-muted)", fontStyle: "italic" }}>
                      {token ? "Click the asset in the 3D scene or select above to get AI analysis." : "Log in to get AI analysis."}
                    </div>
                  ) : (
                    <div style={{
                      height: 80,
                      background: "linear-gradient(90deg, var(--orion-border) 25%, rgba(71,85,105,0.6) 50%, var(--orion-border) 75%)",
                      backgroundSize: "200% 100%",
                      animation: "skeletonShimmer 1.5s infinite linear",
                      borderRadius: 8,
                    }} />
                  )}
                </div>
              </div>
            )}

            {!assetInfo && (
              <div style={{ padding: 24, color: "var(--orion-text-muted)", fontSize: 13, textAlign: "center" }}>
                Select an asset from the 3D scene or the list above.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
