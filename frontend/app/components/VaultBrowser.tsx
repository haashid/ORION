'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Archive, Folder, Search, Upload, FolderOpen, FileText, ChevronRight, Loader, AlertTriangle, Sparkles, Check, X, File, Image as ImageIcon, Video, FileSpreadsheet, FileJson, Box, Map, Plus, Grid, List, Trash, FileBox, Database, HardDrive, BarChart3, Fingerprint } from 'lucide-react';
import { vaultSearch, vaultUpload, getVaultDrive, VaultSearchResult, FilingSuggestion, VaultDriveData, createVaultFolder, deleteVaultFile } from '../../lib/api';
import Modal from './Modal';
import FileViewer from './FileViewer';
import { useToast } from './ToastContext';
import { useVault } from '../../lib/VaultContext';

interface VaultBrowserProps {
  token: string;
  username: string;
  initialSearchQuery?: string;
}

type ViewMode = 'grid' | 'list';

interface UploadState {
  file: File | null;
  suggestion: FilingSuggestion | null;
  loading: boolean;
  error: string | null;
  approved: boolean;
}

const getModalityIcon = (docType: string, filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  
  if (['csv', 'xlsx', 'xls', 'sql'].includes(ext || '')) return <FileSpreadsheet size={18} color="#10b981" />; // Green
  if (['json', 'xml', 'log'].includes(ext || '')) return <FileJson size={18} color="#f59e0b" />; // Amber
  if (['pdf', 'docx', 'txt', 'eml', 'md'].includes(ext || '')) return <FileText size={18} color="#3b82f6" />; // Blue
  if (['png', 'jpg', 'jpeg', 'tiff', 'sat'].includes(ext || '')) return <ImageIcon size={18} color="#ec4899" />; // Pink
  if (['mp4', 'avi', 'mov'].includes(ext || '')) return <Video size={18} color="#8b5cf6" />; // Purple
  if (['las', 'pt'].includes(ext || '')) return <BarChart3 size={18} color="#6366f1" />; // Indigo
  if (['obj', 'stl', 'ifc', 'glb', 'dwg'].includes(ext || '')) return <Box size={18} color="#06b6d4" />; // Cyan
  if (['geojson', 'shp', 'kml'].includes(ext || '')) return <Map size={18} color="#14b8a6" />; // Teal
  
  if (docType === 'daily_drilling_report') return <FileText size={18} color="#3b82f6" />;
  if (docType === 'seismic_data') return <Database size={18} color="#8b5cf6" />;
  if (docType === 'well_log') return <BarChart3 size={18} color="#6366f1" />;
  
  return <File size={18} color="#94a3b8" />;
};

const getModalityColor = (docType: string, filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['csv', 'xlsx', 'xls', 'sql'].includes(ext || '')) return '#10b981';
  if (['json', 'xml', 'log'].includes(ext || '')) return '#f59e0b';
  if (['pdf', 'docx', 'txt', 'eml', 'md'].includes(ext || '')) return '#3b82f6';
  if (['png', 'jpg', 'jpeg', 'tiff', 'sat'].includes(ext || '')) return '#ec4899';
  if (['mp4', 'avi', 'mov'].includes(ext || '')) return '#8b5cf6';
  if (['las', 'pt'].includes(ext || '')) return '#6366f1';
  if (['obj', 'stl', 'ifc', 'glb', 'dwg'].includes(ext || '')) return '#06b6d4';
  if (['geojson', 'shp', 'kml'].includes(ext || '')) return '#14b8a6';
  return '#94a3b8';
};

const getModalityLabel = (filename: string) => {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (['csv', 'xlsx', 'xls', 'sql'].includes(ext || '')) return 'Structured';
  if (['json', 'xml', 'log'].includes(ext || '')) return 'Semi-Structured';
  if (['pdf', 'docx', 'txt', 'eml', 'md'].includes(ext || '')) return 'Unstructured';
  if (['png', 'jpg', 'jpeg', 'tiff', 'sat'].includes(ext || '')) return 'Image';
  if (['mp4', 'avi', 'mov'].includes(ext || '')) return 'Video';
  if (['las', 'pt'].includes(ext || '')) return 'Time Series';
  if (['obj', 'stl', 'ifc', 'glb', 'dwg'].includes(ext || '')) return '3D/CAD';
  if (['geojson', 'shp', 'kml'].includes(ext || '')) return 'Geospatial';
  return 'Document';
};

export default function VaultBrowser({ token, username, initialSearchQuery = '' }: VaultBrowserProps) {
  const { toast } = useToast() || {};
  const { currentPath, setCurrentPath, refreshTrigger, triggerRefresh } = useVault();
  
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [driveData, setDriveData] = useState<VaultDriveData>({ folders: [], files: [] });
  const [rootFolders, setRootFolders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [searchResults, setSearchResults] = useState<VaultSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(!!initialSearchQuery);
  
  // Modals
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  const [uploadState, setUploadState] = useState<UploadState>({
    file: null, suggestion: null, loading: false, error: null, approved: false,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Content Viewer Modal
  const [viewFileUrl, setViewFileUrl] = useState<string | null>(null);
  const [viewFileName, setViewFileName] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    if (isSearching && searchQuery) {
      handleSearch();
    } else {
      loadDrive();
    }
    
    // Fetch root folders for sidebar
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080'}/api/v1/vault/files?parent_path=${encodeURIComponent('/')}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(data => {
       if (data.folders) setRootFolders(data.folders);
    })
    .catch(console.error);
    
  }, [token, currentPath, refreshTrigger, isSearching]);

  const loadDrive = async () => {
    setLoading(true);
    try {
      const data = await getVaultDrive(currentPath, token);
      setDriveData(data);
    } catch (e) {
      console.error(e);
      setDriveData({ folders: [], files: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setIsSearching(false);
      return;
    }
    setLoading(true);
    setIsSearching(true);
    try {
      const results = await vaultSearch(searchQuery, token);
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    try {
      await createVaultFolder(newFolderName, currentPath, token);
      setIsNewFolderOpen(false);
      setNewFolderName('');
      triggerRefresh();
      toast?.({ message: 'Folder created successfully.', type: 'success' });
    } catch (e) {
      toast?.({ message: 'Failed to create folder.', type: 'error' });
    }
  };

  const handleDeleteFile = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this file?')) return;
    try {
      await deleteVaultFile(docId, token);
      triggerRefresh();
      toast?.({ message: 'File deleted.', type: 'success' });
    } catch (e) {
      toast?.({ message: 'Failed to delete file.', type: 'error' });
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadState({ file, suggestion: null, loading: true, error: null, approved: false });
    setIsUploadOpen(true);
    try {
      const resp = await vaultUpload(file, token, username);
      if (currentPath !== '/') {
        resp.suggested_filing.department = 'custom';
        resp.suggested_filing.project = currentPath.replace(/^\//, ''); 
      }
      setUploadState((prev) => ({ ...prev, suggestion: resp.suggested_filing, loading: false }));
    } catch (err: unknown) {
      setUploadState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Upload analysis failed',
      }));
    }
  };

  const handleApproveUpload = async () => {
    if (!uploadState.file || !uploadState.suggestion) return;
    setUploadState((p) => ({ ...p, loading: true, error: null }));
    try {
      const dataStr = JSON.stringify({
        ...uploadState.suggestion,
        parent_path: currentPath
      });
      const formData = new FormData();
      formData.append('file', uploadState.file);
      formData.append('data', dataStr);

      const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080') + '/api/v1';
      const res = await fetch(`${API_BASE}/vault/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) throw new Error('Approve failed');
      
      setUploadState((p) => ({ ...p, loading: false, approved: true }));
      toast?.({ message: 'Document uploaded to Vault successfully.', type: 'success' });
      triggerRefresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setUploadState((p) => ({ ...p, loading: false, error: msg }));
      toast?.({ message: `Upload failed: ${msg}`, type: 'error' });
    }
  };

  const openFileViewer = (docId: string, fileName: string) => {
    const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8080') + '/api/v1';
    setViewFileUrl(`${API_BASE}/vault/file/${docId}/content?token=${token}`);
    setViewFileName(fileName);
  };

  const breadcrumbs = currentPath.split('/').filter(Boolean);

  return (
    <div className="vault-container">
      <style dangerouslySetInnerHTML={{__html: `
        .vault-container {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 70vh;
          background: var(--glass-bg, rgba(15, 23, 42, 0.7));
          backdrop-filter: blur(20px);
          border-radius: 16px;
          border: 1px solid var(--orion-border, rgba(255, 255, 255, 0.05));
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
          overflow: hidden;
          font-family: var(--orion-font-sans, 'Inter', sans-serif);
          color: var(--orion-text-primary, #f8fafc);
        }
        .vault-header {
          padding: 16px 24px;
          border-bottom: 1px solid var(--orion-border, rgba(255, 255, 255, 0.05));
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: var(--orion-bg-header, rgba(15, 23, 42, 0.4));
        }
        .vault-search {
          display: flex;
          align-items: center;
          background: var(--orion-bg-input, rgba(30, 41, 59, 0.6));
          border: 1px solid var(--orion-border-light, rgba(255, 255, 255, 0.1));
          border-radius: 30px;
          padding: 8px 16px;
          width: 350px;
          transition: all 0.2s ease;
        }
        .vault-search:focus-within {
          background: rgba(30, 41, 59, 0.9);
          border-color: #6366f1;
          box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
        }
        .vault-search input {
          flex: 1;
          background: transparent;
          border: none;
          color: var(--orion-text-primary, #f8fafc);
          font-size: 14px;
          padding: 2px 8px;
          outline: none;
        }
        .vault-search input::placeholder {
          color: var(--orion-text-muted, #64748b);
        }
        .vault-btn-icon {
          background: transparent;
          border: none;
          color: var(--orion-text-secondary, #94a3b8);
          cursor: pointer;
          border-radius: 6px;
          padding: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;
        }
        .vault-btn-icon:hover {
          background: var(--orion-bg-card, rgba(255, 255, 255, 0.1));
          color: var(--orion-text-primary, #f8fafc);
        }
        .vault-main {
          display: flex;
          flex: 1;
          overflow: hidden;
        }
        .vault-sidebar {
          width: 260px;
          border-right: 1px solid var(--orion-border, rgba(255, 255, 255, 0.05));
          padding: 24px 16px;
          display: flex;
          flex-direction: column;
          gap: 24px;
          background: var(--orion-bg-panel, rgba(15, 23, 42, 0.2));
        }
        .new-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #fff;
          border: none;
          padding: 12px 20px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          width: 100%;
          box-shadow: 0 4px 14px rgba(99, 102, 241, 0.3);
          transition: all 0.2s ease;
        }
        .new-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4);
        }
        .sidebar-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 14px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: var(--orion-text-secondary, #cbd5e1);
          transition: all 0.2s;
        }
        .sidebar-item:hover {
          background: var(--orion-border-light, rgba(255, 255, 255, 0.05));
          color: var(--orion-text-primary, #f8fafc);
        }
        .sidebar-item.active {
          background: var(--orion-indigo-dim, rgba(99, 102, 241, 0.15));
          color: var(--orion-indigo, #818cf8);
        }
        .vault-content {
          flex: 1;
          padding: 32px;
          overflow-y: auto;
        }
        .vault-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 20px;
          align-content: start;
        }
        .vault-card {
          background: var(--orion-bg-card, rgba(30, 41, 59, 0.4));
          border: 1px solid var(--orion-border-light, rgba(255, 255, 255, 0.05));
          border-radius: 12px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          overflow: hidden;
          transition: all 0.2s ease;
          position: relative;
        }
        .vault-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
          border-color: var(--orion-border, rgba(255, 255, 255, 0.15));
        }
        .card-preview {
          height: 130px;
          background: var(--orion-bg-panel, rgba(15, 23, 42, 0.6));
          display: flex;
          align-items: center;
          justify-content: center;
          border-bottom: 1px solid var(--orion-border-light, rgba(255, 255, 255, 0.05));
          position: relative;
          overflow: hidden;
        }
        .card-preview::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: radial-gradient(circle at center, rgba(255,255,255,0.05) 0%, transparent 70%);
        }
        .card-info {
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .card-name {
          font-size: 14px;
          font-weight: 600;
          color: var(--orion-text-primary, #f8fafc);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .modality-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          background: rgba(255,255,255,0.05);
        }
        .folder-card {
          display: flex;
          align-items: center;
          gap: 16px;
          background: var(--orion-bg-card, rgba(30, 41, 59, 0.4));
          border: 1px solid var(--orion-border-light, rgba(255, 255, 255, 0.05));
          border-radius: 12px;
          padding: 16px 20px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .folder-card:hover {
          background: var(--orion-bg-panel, rgba(30, 41, 59, 0.8));
          border-color: var(--orion-indigo-border, rgba(99, 102, 241, 0.3));
          transform: translateY(-2px);
        }
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          min-height: 200px;
          color: var(--orion-text-muted, #64748b);
          text-align: center;
        }
        .empty-state-icon {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.02);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
        }
        
        .list-row {
          display: flex;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid var(--orion-border-light, rgba(255, 255, 255, 0.05));
          cursor: pointer;
          transition: all 0.2s;
        }
        .list-row:hover {
          background: var(--orion-border-light, rgba(255, 255, 255, 0.03));
        }
        .viewer-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 40px;
        }
        .viewer-modal {
          background: #0f172a;
          border-radius: 16px;
          width: 100%;
          max-width: 1200px;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 25px 50px -12px rgba(0,0,0,1);
        }
        
        #new-dropdown.show { display: flex !important; }
        .dropdown {
          position: absolute;
          top: 60px;
          left: 0;
          background: var(--orion-bg-panel, #1e293b);
          border: 1px solid var(--orion-border, rgba(255,255,255,0.1));
          border-radius: 12px;
          width: 220px;
          padding: 8px;
          display: none;
          flex-direction: column;
          box-shadow: 0 10px 30px rgba(0,0,0,0.5);
          z-index: 20;
        }
        .dropdown-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: transparent;
          border: none;
          color: var(--orion-text-primary, #f8fafc);
          text-align: left;
          cursor: pointer;
          font-size: 14px;
          border-radius: 8px;
          transition: background 0.2s;
        }
        .dropdown-item:hover {
          background: var(--orion-indigo-dim, rgba(99, 102, 241, 0.2));
        }
      `}} />

      {/* ── TOP HEADER ── */}
      <div className="vault-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '18px', fontWeight: 600 }}>
          <span 
            style={{ color: 'var(--orion-text-muted, #94a3b8)', cursor: 'pointer' }} 
            onClick={() => { setCurrentPath('/'); setIsSearching(false); }}
          >
            Vault
          </span>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              <ChevronRight size={18} color="var(--orion-text-muted, #475569)" />
              <span 
                style={{ color: i === breadcrumbs.length - 1 ? 'var(--orion-text-primary, #f8fafc)' : 'var(--orion-text-muted, #94a3b8)', cursor: 'pointer' }}
                onClick={() => {
                  const newPath = '/' + breadcrumbs.slice(0, i + 1).join('/');
                  setCurrentPath(newPath);
                  setIsSearching(false);
                }}
              >
                {b}
              </span>
            </React.Fragment>
          ))}
          {isSearching && (
            <>
              <ChevronRight size={18} color="var(--orion-text-muted, #475569)" />
              <span style={{ color: 'var(--orion-indigo-light, #818cf8)' }}>Search Results</span>
            </>
          )}
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div className="vault-search">
            <Search size={16} color="var(--orion-text-muted, #64748b)" />
            <input 
              placeholder="Search data vaults..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
            />
            {searchQuery && (
              <button className="vault-btn-icon" onClick={() => { setSearchQuery(''); setIsSearching(false); }}>
                <X size={14} />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '4px', background: 'var(--orion-bg-input, rgba(30, 41, 59, 0.6))', borderRadius: '8px', padding: '4px' }}>
            <button 
              className="vault-btn-icon" 
              style={{ background: viewMode === 'grid' ? 'var(--orion-bg-card, rgba(255,255,255,0.1))' : 'transparent', color: viewMode === 'grid' ? 'var(--orion-text-primary, #fff)' : 'var(--orion-text-muted, #64748b)' }} 
              onClick={() => setViewMode('grid')}
            >
              <Grid size={16} />
            </button>
            <button 
              className="vault-btn-icon" 
              style={{ background: viewMode === 'list' ? 'var(--orion-bg-card, rgba(255,255,255,0.1))' : 'transparent', color: viewMode === 'list' ? 'var(--orion-text-primary, #fff)' : 'var(--orion-text-muted, #64748b)' }} 
              onClick={() => setViewMode('list')}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="vault-main">
        {/* ── SIDEBAR ── */}
        <div className="vault-sidebar">
          <div style={{ position: 'relative' }}>
            <button className="new-btn" onClick={() => document.getElementById('new-dropdown')?.classList.toggle('show')}>
              <Plus size={18} strokeWidth={2.5} /> New Item
            </button>
            <div id="new-dropdown" className="dropdown">
              <button className="dropdown-item" onClick={() => { document.getElementById('new-dropdown')?.classList.remove('show'); fileInputRef.current?.click(); }}>
                <Upload size={16} color="#818cf8" /> Upload Data
              </button>
              <button className="dropdown-item" onClick={() => { document.getElementById('new-dropdown')?.classList.remove('show'); setIsNewFolderOpen(true); }}>
                <Folder size={16} color="#34d399" /> New Project Folder
              </button>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div 
              className={`sidebar-item ${currentPath === '/' && !isSearching ? 'active' : ''}`}
              onClick={() => { setCurrentPath('/'); setIsSearching(false); }}
            >
              <HardDrive size={18} />
              <span>My Drive</span>
            </div>
            
            <div style={{ marginTop: '24px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--orion-text-muted, #64748b)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px', paddingLeft: '14px' }}>
                Projects
              </div>
              {rootFolders.map(f => (
                <div 
                  key={f.id} 
                  className={`sidebar-item ${currentPath.includes(`/${f.name}`) ? 'active' : ''}`}
                  onClick={() => setCurrentPath(`/${f.name}`)}
                  style={{ paddingLeft: '24px' }}
                >
                  <FolderOpen size={16} color={currentPath.includes(`/${f.name}`) ? 'var(--orion-indigo-light, #818cf8)' : 'var(--orion-text-secondary, #94a3b8)'} />
                  <span style={{ fontSize: '13px' }}>{f.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── CONTENT AREA ── */}
        <div className="vault-content">
          {loading ? (
            <div className="empty-state">
              <Loader size={32} style={{ animation: 'spin 1s linear infinite', color: '#818cf8', marginBottom: '16px' }} />
              <p style={{ fontSize: '16px' }}>Fetching secure data vault...</p>
            </div>
          ) : isSearching ? (
            <div className="vault-grid">
              {searchResults.length === 0 ? (
                <div className="empty-state" style={{ gridColumn: '1 / -1' }}>No results found for "{searchQuery}".</div>
              ) : (
                searchResults.map(r => (
                  <div key={r.doc_id} className="vault-card" onClick={() => openFileViewer(r.doc_id, r.document.substring(0, 20) + '...')}>
                    <div className="card-preview">
                       <Fingerprint size={48} color="rgba(255,255,255,0.1)" />
                    </div>
                    <div className="card-info">
                      <div className="card-name">{r.doc_type?.replace(/_/g, ' ') || 'Document'}</div>
                      <div style={{ fontSize: '12px', color: '#94a3b8' }}>Located in: {r.folder_path || '/'}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              {currentPath !== '/' && (
                <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--orion-green-dim, rgba(52, 211, 153, 0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FolderOpen size={24} color="var(--orion-green, #34d399)" />
                  </div>
                  <div>
                    <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0, color: 'var(--orion-text-primary, #f8fafc)' }}>{currentPath.split('/').pop()}</h2>
                    <p style={{ color: 'var(--orion-text-secondary, #94a3b8)', fontSize: '14px', margin: '4px 0 0 0' }}>Project Folder</p>
                  </div>
                </div>
              )}
              {driveData.folders.length === 0 && driveData.files.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <FolderOpen size={36} color="var(--orion-text-muted, #475569)" />
                  </div>
                  <h3 style={{ fontSize: '18px', color: 'var(--orion-text-primary, #f8fafc)', marginBottom: '8px' }}>Project folder is empty</h3>
                  <p style={{ fontSize: '14px', maxWidth: '300px' }}>Securely upload industrial data, telemetry, or documents here to embed them in ORION.</p>
                </div>
              ) : (
                <div className={viewMode === 'grid' ? 'vault-grid' : ''} style={viewMode === 'list' ? { display: 'flex', flexDirection: 'column' } : {}}>
                  {driveData.folders.map(f => (
                    viewMode === 'grid' ? (
                      <div key={f.id} className="folder-card" onClick={() => setCurrentPath(currentPath === '/' ? `/${f.name}` : `${currentPath}/${f.name}`)}>
                        <div style={{ background: 'rgba(52, 211, 153, 0.1)', padding: '10px', borderRadius: '10px' }}>
                          <Folder size={24} color="#34d399" fill="rgba(52, 211, 153, 0.2)" />
                        </div>
                        <span style={{ fontSize: '15px', fontWeight: 600 }}>{f.name}</span>
                      </div>
                    ) : (
                      <div key={f.id} className="list-row" onClick={() => setCurrentPath(currentPath === '/' ? `/${f.name}` : `${currentPath}/${f.name}`)}>
                        <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '16px', fontSize: '14px', fontWeight: 500 }}>
                           <Folder size={20} color="#34d399" fill="rgba(52, 211, 153, 0.2)" />
                           {f.name}
                        </div>
                        <div style={{ flex: 1, color: 'var(--orion-text-secondary, #94a3b8)', fontSize: '13px' }}>Project Folder</div>
                        <div style={{ width: '50px' }}></div>
                      </div>
                    )
                  ))}
                  
                  {driveData.files.map(f => {
                    const icon = getModalityIcon(f.doc_type, f.name);
                    const color = getModalityColor(f.doc_type, f.name);
                    const label = getModalityLabel(f.name);
                    
                    return viewMode === 'grid' ? (
                      <div key={f.doc_id} className="vault-card" onClick={() => openFileViewer(f.doc_id, f.name)}>
                        <div className="card-preview">
                           <div style={{ transform: 'scale(1.5)', opacity: 0.8, filter: `drop-shadow(0 0 10px ${color})` }}>
                             {icon}
                           </div>
                        </div>
                        <div className="card-info">
                          <div className="card-name" title={f.name}>{f.name}</div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                            <div className="modality-badge" style={{ color }}>
                              {label}
                            </div>
                            <button 
                              className="vault-btn-icon" 
                              style={{ padding: '4px' }}
                              onClick={(e) => handleDeleteFile(f.doc_id, e)}
                            >
                              <Trash size={14} color="#ef4444" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div key={f.doc_id} className="list-row" onClick={() => openFileViewer(f.doc_id, f.name)}>
                        <div style={{ flex: 2, display: 'flex', alignItems: 'center', gap: '16px', fontSize: '14px', fontWeight: 500 }}>
                           {icon}
                           {f.name}
                        </div>
                        <div style={{ flex: 1 }}>
                          <span className="modality-badge" style={{ color, background: 'transparent', padding: 0 }}>{label}</span>
                        </div>
                        <div style={{ width: '50px', display: 'flex', justifyContent: 'flex-end' }}>
                          <button className="vault-btn-icon" onClick={(e) => handleDeleteFile(f.doc_id, e)}>
                            <Trash size={16} color="#ef4444" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ── MODALS ── */}

      <Modal isOpen={isNewFolderOpen} onClose={() => setIsNewFolderOpen(false)} title="Create Project Folder">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <input 
            autoFocus
            style={{ width: '100%', padding: '12px 16px', background: 'var(--orion-bg-input, rgba(15,23,42,0.5))', border: '1px solid var(--orion-border-light, rgba(255,255,255,0.1))', borderRadius: '8px', color: 'var(--orion-text-primary, #fff)', fontSize: '15px', outline: 'none' }}
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="e.g. Volve Field Development"
            onKeyDown={(e) => { if (e.key === 'Enter') handleCreateFolder(); }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button style={{ padding: '10px 16px', background: 'transparent', border: 'none', color: 'var(--orion-text-secondary, #94a3b8)', cursor: 'pointer', fontWeight: 600 }} onClick={() => setIsNewFolderOpen(false)}>Cancel</button>
            <button style={{ padding: '10px 24px', background: 'var(--orion-indigo, #818cf8)', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 12px rgba(129, 140, 248, 0.4)' }} onClick={handleCreateFolder}>Create Folder</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload to Vault">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {uploadState.loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--orion-text-secondary, #94a3b8)', padding: '16px 0' }}>
              <Loader size={18} style={{ animation: 'spin 1s linear infinite', color: 'var(--orion-indigo-light, #818cf8)' }} /> Running multi-modal analysis...
            </div>
          )}
          {uploadState.error && (
            <div style={{ background: 'var(--orion-red-dim, rgba(239, 68, 68, 0.1))', border: '1px solid var(--orion-border, rgba(239, 68, 68, 0.2))', borderRadius: '8px', padding: '12px', color: 'var(--orion-red, #f87171)', display: 'flex', gap: '8px' }}>
              <AlertTriangle size={16} /> {uploadState.error}
            </div>
          )}
          {uploadState.suggestion && !uploadState.approved && (
            <div style={{ background: 'var(--orion-indigo-dim, rgba(99, 102, 241, 0.1))', border: '1px solid var(--orion-indigo-border, rgba(99, 102, 241, 0.3))', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--orion-indigo, #818cf8)', background: 'var(--orion-indigo-dim, rgba(99, 102, 241, 0.2))', padding: '4px 10px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={12} /> AI Classification
                </span>
                <span style={{ fontSize: '13px', color: 'var(--orion-text-secondary, #94a3b8)' }}>{uploadState.file?.name}</span>
              </div>
              <div style={{ background: 'var(--orion-bg-input, rgba(15,23,42,0.5))', borderRadius: '8px', padding: '12px 16px', fontSize: '14px', color: 'var(--orion-text-primary, #f8fafc)', border: '1px dashed var(--orion-border-light, rgba(255,255,255,0.1))' }}>
                Target Path: <span style={{ color: 'var(--orion-green, #34d399)', fontWeight: 600 }}>{currentPath === '/' ? '' : currentPath}/{uploadState.suggestion.doc_type}</span>
              </div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                <button style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, var(--orion-green), var(--orion-slate-300))', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }} onClick={handleApproveUpload}>
                  <Check size={16} /> Approve & Embed
                </button>
              </div>
            </div>
          )}
          {uploadState.approved && (
            <div style={{ background: 'var(--orion-green-dim, rgba(16, 185, 129, 0.1))', border: '1px solid var(--orion-green-dim, rgba(16, 185, 129, 0.3))', borderRadius: '12px', padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--orion-green-dim, rgba(16, 185, 129, 0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Check size={24} color="var(--orion-green, #10b981)" />
              </div>
              <div>
                <h3 style={{ color: 'var(--orion-text-primary, #f8fafc)', fontSize: '16px', marginBottom: '4px' }}>Data Indexed Successfully</h3>
                <p style={{ color: 'var(--orion-green, #34d399)', fontSize: '13px' }}>Asset is now available globally in ORION context.</p>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {viewFileUrl && (
        <div className="viewer-overlay" onClick={() => setViewFileUrl(null)}>
          <div className="viewer-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(15,23,42,0.9)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                 <FileText size={20} color="#818cf8" />
                 <span style={{ fontWeight: 600, fontSize: '16px', color: '#f8fafc' }}>{viewFileName}</span>
              </div>
              <button style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }} onClick={() => setViewFileUrl(null)}>
                <X size={24} />
              </button>
            </div>
            <div style={{ flex: 1, background: '#fff', overflow: 'hidden' }}>
               <FileViewer url={viewFileUrl} fileName={viewFileName || 'document'} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
