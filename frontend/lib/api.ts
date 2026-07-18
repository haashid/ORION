/**
 * frontend/lib/api.ts
 * Typed API client for ORION backend.
 * All requests go through /api/v1/ prefix.
 */

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080') + '/api/v1';

// ── Auth ──────────────────────────────────────────────────────────────────

export interface LoginResponse {
  access_token: string;
  token_type: string;
  role: string;
  is_admin: boolean;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { detail?: string }).detail ?? 'Invalid username or password');
  }
  return res.json();
}

export async function getMe(token: string) {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) throw new Error('Failed to fetch profile');
  return res.json();
}

// ── Ask ───────────────────────────────────────────────────────────────────

export interface AskResponse {
  answer_text: string;
  verdict: VerdictResult | null;
  model_used: string;
}

export async function askQuestion(
  question: string,
  token: string,
  wellId?: string,
  modelOverride?: string,
  image?: File,
  document?: File,
  vaultPath?: string,
  endpoint: string = '/ask',
): Promise<AskResponse> {
  const formData = new FormData();
  formData.append('question', question);
  if (wellId) formData.append('well_id', wellId);
  if (modelOverride) formData.append('model_override', modelOverride);
  if (image) formData.append('image', image);
  if (document) formData.append('document', document);
  if (vaultPath && vaultPath !== '/') formData.append('vault_path', vaultPath);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) {
       if (res.status === 503) {
           throw new Error('AI service is temporarily unavailable. Please try again in a few seconds.');
       }
       throw new Error(`/ask failed: ${res.status}`);
    }
    return res.json();
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Request timed out after 30 seconds.');
    }
    throw err;
  }
}

// ── Physics verdict ────────────────────────────────────────────────────────

export interface VerdictResult {
  status: 'validated' | 'corrected' | 'flagged';
  llm_claim: number;
  physics_p10: number;
  physics_p50: number;
  physics_p90: number;
  explanation: string;
}

// ── Wells ─────────────────────────────────────────────────────────────────

export interface Well {
  well_id: string;
  field_name: string | null;
  well_type: string | null;
}

export async function getWells(token: string): Promise<Well[]> {
  const res = await fetch(`${API_BASE}/wells`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`/wells failed: ${res.status}`);
  const data = await res.json();
  return data.wells ?? [];
}

// ── History ───────────────────────────────────────────────────────────────

export interface HistoryPoint {
  date: string;
  oil_rate_bbl_day: number | null;
  water_cut_pct: number | null;
  gas_rate_mscf_day: number | null;
  bottomhole_pressure_psi: number | null;
}

export async function getHistory(wellId: string, token: string): Promise<HistoryPoint[]> {
  const res = await fetch(`${API_BASE}/history/${encodeURIComponent(wellId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.history ?? [];
}

// ── Assets ────────────────────────────────────────────────────────────────

export interface Asset {
  well_id: string;
  field_name: string | null;
  well_type: string | null;
  latitude: number | null;
  longitude: number | null;
  drone_finding: {
    finding_type: string;
    confidence: number;
    finding_id: number;
  } | null;
}

export async function getAssets(token: string): Promise<Asset[]> {
  const res = await fetch(`${API_BASE}/assets`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.assets ?? [];
}

// ── Investigations ──────────────────────────────────────────────────────────

export interface Investigation {
  investigation_id: number;
  role_name: string | null;
  question: string;
  well_id: string | null;
  verdict: string | null;
  confidence_score: number | null;
  model_used: string | null;
  created_at: string | null;
  answer_preview: string;
}

export async function getInvestigations(token: string, limit = 50): Promise<Investigation[]> {
  const res = await fetch(`${API_BASE}/investigations?limit=${limit}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  return res.json();
}

// ── Vault ─────────────────────────────────────────────────────────────────

export interface VaultSearchResult {
  doc_id: string;
  document: string;
  department?: string;
  project?: string;
  well_id?: string;
  doc_type?: string;
  folder_path?: string;
  version?: number;
}

export async function vaultSearch(query: string, token: string, department?: string, docType?: string): Promise<VaultSearchResult[]> {
  const params = new URLSearchParams({ query });
  if (department) params.append('department', department);
  if (docType) params.append('doc_type', docType);
  const res = await fetch(`${API_BASE}/vault/search?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

export interface FilingSuggestion {
  department: string;
  project: string;
  well_id: string;
  doc_type: string;
}

export async function vaultUpload(
  file: File,
  token: string,
  uploadedBy: string,
): Promise<{ suggested_filing: FilingSuggestion }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('uploaded_by', uploadedBy);
  const res = await fetch(`${API_BASE}/vault/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  return res.json();
}

export interface VaultFolder {
  department: string;
  project: string | null;
  well_id: string | null;
  doc_type: string | null;
  count: number;
}

export async function getVaultFolders(token: string): Promise<VaultFolder[]> {
  const res = await fetch(`${API_BASE}/vault/folders`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.folders ?? [];
}

export interface VaultDriveFolder {
  id: number;
  name: string;
  color: string | null;
}

export interface VaultDriveFile {
  doc_id: string;
  name: string;
  doc_type: string;
  department: string;
  project: string;
  version: number;
}

export interface VaultDriveData {
  folders: VaultDriveFolder[];
  files: VaultDriveFile[];
}

export async function getVaultDrive(parentPath: string, token: string): Promise<VaultDriveData> {
  const res = await fetch(`${API_BASE}/vault/files?parent_path=${encodeURIComponent(parentPath)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return { folders: [], files: [] };
  return res.json();
}

export async function createVaultFolder(name: string, parentPath: string, token: string, color?: string) {
  const res = await fetch(`${API_BASE}/vault/folder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ folder_name: name, parent_path: parentPath, icon_color: color }),
  });
  if (!res.ok) throw new Error('Failed to create folder');
  return res.json();
}

export async function deleteVaultFile(docId: string, token: string) {
  const res = await fetch(`${API_BASE}/vault/file/${docId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Failed to delete file');
  return res.json();
}
