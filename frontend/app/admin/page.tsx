"use client";
/**
 * Admin Panel — /admin
 * Server-side gated: only users with is_admin=true can access.
 * Tabs: Users | Agent Config | Health | Activity Logs
 */
import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const TAB_CONFIG = ["Users", "Agent Configs", "Health", "Logs"] as const;
type Tab = (typeof TAB_CONFIG)[number];

// ── Styles ────────────────────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: "100vh",
    background: "#0a0c0e",
    fontFamily: "Inter, system-ui, sans-serif",
    color: "var(--orion-text-primary)",
  } as React.CSSProperties,
  header: {
    padding: "0 32px",
    height: 64,
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    background: "rgba(10,12,14,0.95)",
    backdropFilter: "blur(16px)",
    position: "sticky" as const,
    top: 0,
    zIndex: 100,
  } as React.CSSProperties,
  body: { maxWidth: 1100, margin: "0 auto", padding: "32px 24px" } as React.CSSProperties,
  card: {
    background: "rgba(232,236,238,0.04)",
    backdropFilter: "blur(18px)",
    WebkitBackdropFilter: "blur(18px)",
    border: "1px solid rgba(255,255,255,0.06)",
    borderTopColor: "rgba(255,255,255,0.08)",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)",
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
  } as React.CSSProperties,
  table: { width: "100%", borderCollapse: "collapse" as const, fontSize: 13 },
  th: {
    textAlign: "left" as const, padding: "10px 14px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    color: "var(--orion-text-muted)", fontSize: 11, letterSpacing: "0.08em", fontWeight: 600,
  },
  td: {
    padding: "10px 14px",
    borderBottom: "1px solid rgba(255,255,255,0.04)",
    color: "var(--orion-text-secondary)",
  },
  badge: (color: string) => ({
    padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600,
    background: `${color}22`, color, border: `1px solid ${color}44`,
  }) as React.CSSProperties,
  input: {
    background: "var(--orion-border)", border: "1px solid var(--orion-border)",
    borderRadius: 6, color: "var(--orion-text-primary)", padding: "6px 10px", fontSize: 13,
    outline: "none", width: "100%",
  } as React.CSSProperties,
  btn: {
    padding: "7px 16px", borderRadius: 7, fontSize: 13, cursor: "pointer",
    border: "1px solid rgba(63,168,163,0.4)",
    background: "rgba(63,168,163,0.12)", color: "var(--orion-indigo-light)", transition: "all 0.15s",
  } as React.CSSProperties,
};

export default function AdminPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("Users");
  const [users, setUsers] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [editingAgent, setEditingAgent] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);

  useEffect(() => {
    const t = localStorage.getItem("orion_token") || "";
    const admin = localStorage.getItem("orion_is_admin") === "true";
    setToken(t);
    setIsAdmin(admin);
    if (!t || !admin) {
      router.replace("/login");
    }
  }, [router]);

  const fetchJson = useCallback(
    async (path: string) => {
      const r = await fetch(`${API_BASE}/api/v1${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!r.ok) throw new Error(`${r.status}`);
      return r.json();
    },
    [token]
  );

  useEffect(() => {
    if (!token || !isAdmin) return;
    fetchJson("/admin/users").then(setUsers).catch(console.error);
    fetchJson("/admin/summary").then(setSummary).catch(console.error);
    fetch(`${API_BASE}/health`).then((r) => r.json()).then(setHealth).catch(console.error);
  }, [token, isAdmin, fetchJson]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    if (activeTab === "Agent Configs") fetchJson("/admin/agents").then(setAgents).catch(console.error);
    if (activeTab === "Users") {
      fetchJson("/admin/roles").then(setRoles).catch(console.error);
      fetchJson("/admin/agents").then(setAgents).catch(console.error);
    }
    if (activeTab === "Logs") fetchJson("/admin/logs?limit=100").then(setLogs).catch(console.error);
  }, [activeTab, token, isAdmin, fetchJson]);

  const saveUserRole = async (userId: number) => {
    if (!selectedRoleId) return;
    try {
      await fetch(`${API_BASE}/api/v1/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role_id: selectedRoleId }),
      });
      setEditingUserId(null);
      fetchJson("/admin/users").then(setUsers).catch(console.error);
    } catch (e) {
      console.error(e);
    }
  };

  const saveAgent = async () => {
    if (!editingAgent) return;
    setSaving(true);
    try {
      await fetch(`${API_BASE}/api/v1/admin/agents/${editingAgent.config_key}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          temperature: editingAgent.temperature,
          response_style: editingAgent.response_style,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      fetchJson("/admin/agents").then(setAgents).catch(console.error);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 22, color: "var(--orion-indigo-light)" }}>⬡</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>ORION Admin Panel</div>
            <div style={{ fontSize: 11, color: "var(--orion-text-muted)" }}>Engineering Intelligence Platform</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "var(--orion-indigo-light)", background: "rgba(63,168,163,0.1)",
            border: "1px solid rgba(63,168,163,0.3)", borderRadius: 6, padding: "4px 10px" }}>
            🔐 ADMIN
          </span>
          <a href="/dashboard/reservoir" style={{ fontSize: 13, color: "var(--orion-text-muted)",
            textDecoration: "none", padding: "6px 12px",
            border: "1px solid rgba(100,116,123,0.3)", borderRadius: 7 }}>
            ← Dashboard
          </a>
        </div>
      </div>

      <div style={S.body}>
        {/* Summary stats */}
        {summary && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 28 }}
            className="orion-kpi-grid">
            {[
              { label: "Total Users", value: summary.total_users, color: "var(--orion-indigo-light)" },
              { label: "Investigations", value: summary.total_investigations, color: "var(--orion-green)" },
              { label: "Demo Mode", value: summary.demo_mode ? "ON" : "OFF", color: summary.demo_mode ? "var(--orion-data-gold)" : "var(--orion-text-muted)" },
            ].map((stat) => (
              <div key={stat.label} style={{ ...S.card, textAlign: "center" }} className="orion-kpi-card">
                <div style={{ fontSize: 28, fontWeight: 800, color: stat.color }}>{stat.value}</div>
                <div style={{ fontSize: 12, color: "var(--orion-text-muted)", marginTop: 4 }}>{stat.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 24, borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          className="admin-tabs">
          {TAB_CONFIG.map((tab) => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 20px", borderRadius: "8px 8px 0 0",
                border: "1px solid", borderBottom: "none",
                borderColor: activeTab === tab ? "rgba(63,168,163,0.4)" : "transparent",
                background: activeTab === tab ? "rgba(63,168,163,0.1)" : "transparent",
                color: activeTab === tab ? "var(--orion-indigo-light)" : "var(--orion-text-muted)",
                cursor: "pointer", fontSize: 13, fontWeight: activeTab === tab ? 600 : 400,
                transition: "all 0.15s",
              }}>
              {tab}
            </button>
          ))}
        </div>

        {/* Users Tab */}
        {activeTab === "Users" && (
          <div style={S.card} className="orion-panel">
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, color: "var(--orion-text-primary)" }}>
              System Users ({users.length})
            </div>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>ID</th>
                  <th style={S.th}>Username</th>
                  <th style={S.th}>Role Assessment & Permissions</th>
                  <th style={S.th}>Privileges</th>
                  <th style={S.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td style={{ ...S.td, color: "var(--orion-text-muted)" }}>#{u.user_id}</td>
                    <td style={S.td}>{u.username}</td>
                    <td style={S.td}>
                      {editingUserId === u.user_id ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <select
                            style={S.input}
                            value={selectedRoleId || ""}
                            onChange={(e) => setSelectedRoleId(Number(e.target.value))}
                          >
                            <option value="" disabled>Select Role...</option>
                            {roles.map(r => (
                              <option key={r.role_id} value={r.role_id}>{r.role_name}</option>
                            ))}
                          </select>
                          {selectedRoleId && (
                            <div style={{ padding: 8, background: "rgba(0,0,0,0.2)", borderRadius: 6, fontSize: 11, border: "1px solid rgba(255,255,255,0.05)" }}>
                              {(() => {
                                const role = roles.find(r => r.role_id === selectedRoleId);
                                const agent = agents.find(a => a.config_key === role?.agent_config_key);
                                return agent ? (
                                  <>
                                    <div style={{ color: "var(--orion-indigo-light)", marginBottom: 4, fontWeight: 600 }}>Grants Access To:</div>
                                    <div style={{ color: "var(--orion-text-secondary)" }}>
                                      {agent.accessible_data?.join(", ") || "No specific data"}
                                    </div>
                                  </>
                                ) : "Loading agent config...";
                              })()}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={S.badge("var(--orion-indigo-light)")}>
                          {u.role_name?.replace(/_/g, " ")}
                        </span>
                      )}
                    </td>
                    <td style={S.td}>
                      {u.is_admin && <span style={S.badge("var(--orion-data-gold)")}>ADMIN</span>}
                    </td>
                    <td style={S.td}>
                      {editingUserId === u.user_id ? (
                        <div style={{ display: "flex", gap: 6 }}>
                          <button style={{ ...S.btn, padding: "4px 8px", fontSize: 11 }} onClick={() => saveUserRole(u.user_id)}>Save</button>
                          <button style={{ ...S.btn, padding: "4px 8px", fontSize: 11, background: "transparent", border: "none", color: "var(--orion-text-muted)" }} onClick={() => setEditingUserId(null)}>Cancel</button>
                        </div>
                      ) : (
                        <button
                          style={{ ...S.btn, padding: "4px 8px", fontSize: 11, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "var(--orion-text-secondary)" }}
                          onClick={() => {
                            setEditingUserId(u.user_id);
                            const currentRole = roles.find(r => r.role_name === u.role_name);
                            setSelectedRoleId(currentRole ? currentRole.role_id : null);
                          }}
                        >
                          Edit Role
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Agent Configs Tab */}
        {activeTab === "Agent Configs" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* Agent list */}
            <div style={S.card} className="orion-panel">
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Agent Configurations</div>
              {agents.map((a) => (
                <div key={a.config_key}
                  onClick={() => setEditingAgent({ ...a })}
                  style={{
                    padding: "10px 12px", borderRadius: 8, cursor: "pointer", marginBottom: 6,
                    border: "1px solid",
                    borderColor: editingAgent?.config_key === a.config_key
                      ? "rgba(63,168,163,0.4)" : "rgba(255,255,255,0.05)",
                    background: editingAgent?.config_key === a.config_key
                      ? "rgba(63,168,163,0.08)" : "transparent",
                    transition: "all 0.15s",
                  }}>
                  <div style={{ fontSize: 13, color: "var(--orion-text-primary)", fontWeight: 600 }}>{a.agent_name}</div>
                  <div style={{ fontSize: 11, color: "var(--orion-text-muted)", marginTop: 2 }}>
                    temp: {a.temperature} · {a.available_tools?.length || 0} tools
                  </div>
                </div>
              ))}
            </div>

            {/* Agent editor */}
            {editingAgent ? (
              <div style={S.card} className="orion-panel">
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
                  Edit: {editingAgent.agent_name}
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, color: "var(--orion-text-muted)", display: "block", marginBottom: 6 }}>
                    Temperature (0.0 – 1.0)
                  </label>
                  <input type="number" min={0} max={1} step={0.1}
                    value={editingAgent.temperature}
                    onChange={(e) => setEditingAgent({ ...editingAgent, temperature: parseFloat(e.target.value) })}
                    style={S.input} />
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontSize: 11, color: "var(--orion-text-muted)", display: "block", marginBottom: 6 }}>
                    Response Style
                  </label>
                  <textarea
                    value={editingAgent.response_style || ""}
                    onChange={(e) => setEditingAgent({ ...editingAgent, response_style: e.target.value })}
                    rows={4}
                    style={{ ...S.input, resize: "vertical", fontFamily: "inherit" }}
                  />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, color: "var(--orion-text-muted)", display: "block", marginBottom: 6 }}>
                    Available Tools
                  </label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {editingAgent.available_tools?.map((tool: string) => (
                      <span key={tool} style={S.badge("var(--orion-indigo-light)")}>{tool}</span>
                    ))}
                  </div>
                </div>
                <button onClick={saveAgent} disabled={saving} style={S.btn}>
                  {saving ? "Saving…" : saved ? "✓ Saved!" : "Save Changes"}
                </button>
              </div>
            ) : (
              <div style={{ ...S.card, display: "flex", alignItems: "center", justifyContent: "center",
                color: "var(--orion-text-muted)", fontSize: 13 }} className="orion-panel">
                Select an agent to edit
              </div>
            )}
          </div>
        )}

        {/* Health Tab */}
        {activeTab === "Health" && (
          <div style={S.card} className="orion-panel">
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>API Health</div>
            {health ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
                {Object.entries(health).map(([k, v]) => (
                  <div key={k} style={{ padding: "12px 16px", borderRadius: 8,
                    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div style={{ fontSize: 11, color: "var(--orion-text-muted)", marginBottom: 4 }}>{k.toUpperCase()}</div>
                    <div style={{ fontSize: 14, fontWeight: 600,
                      color: v === "ok" ? "#6fcf7a" : v === true ? "var(--orion-data-gold)" : "var(--orion-text-secondary)" }}>
                      {String(v)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: "var(--orion-text-muted)" }}>Loading health data…</div>
            )}
          </div>
        )}

        {/* Logs Tab */}
        {activeTab === "Logs" && (
          <div style={S.card} className="orion-panel">
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>
              Audit Logs (recent 100)
            </div>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>Time</th>
                  <th style={S.th}>User</th>
                  <th style={S.th}>Action</th>
                  <th style={S.th}>Detail</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => {
                  const actionColors: Record<string, string> = {
                    LOGIN: "var(--orion-green)",
                    LOGOUT: "var(--orion-text-secondary)",
                    INVESTIGATION_TRIGGER: "var(--orion-indigo-light)",
                    ASK_QUERY: "#a78bfa",
                  };
                  return (
                    <tr key={l.log_id}>
                      <td style={{ ...S.td, color: "var(--orion-text-muted)", fontSize: 11, whiteSpace: "nowrap" as const }}>
                        {l.created_at ? new Date(l.created_at).toLocaleString() : "—"}
                      </td>
                      <td style={S.td}>{l.username}</td>
                      <td style={S.td}>
                        <span style={S.badge(actionColors[l.action] || "var(--orion-text-muted)")}>{l.action}</span>
                      </td>
                      <td style={{ ...S.td, fontSize: 12, color: "var(--orion-text-muted)", maxWidth: 300,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const }}>
                        {l.detail || "—"}
                      </td>
                    </tr>
                  );
                })}
                {!logs.length && (
                  <tr>
                    <td colSpan={4} style={{ ...S.td, textAlign: "center", color: "var(--orion-text-muted)", padding: 32 }}>
                      No audit logs yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
