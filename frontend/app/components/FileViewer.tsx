'use client';
import React, { useEffect, useState } from 'react';
import { Loader, AlertTriangle } from 'lucide-react';

interface FileViewerProps {
  url: string;
  fileName: string;
}

export default function FileViewer({ url, fileName }: FileViewerProps) {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const isImage = ['png', 'jpg', 'jpeg', 'gif', 'svg'].includes(ext);
  const isVideo = ['mp4', 'webm', 'ogg', 'avi', 'mov'].includes(ext);
  
  useEffect(() => {
    if (isImage || isVideo) {
      setLoading(false);
      return;
    }
    
    const fetchContent = async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Failed to fetch (Status: ${res.status}). Response: ${errText.substring(0, 50)} | URL: ${url}`);
        }
        const text = await res.text();
        setContent(text);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, [url, isImage, isVideo]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8', background: 'var(--orion-bg-panel, #0f172a)' }}>
        <Loader className="lucide-spin" style={{marginRight: 8, animation: 'spin 1s linear infinite'}} /> Loading preview...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#ef4444', background: 'var(--orion-bg-panel, #0f172a)' }}>
        <AlertTriangle style={{marginRight: 8}} /> {error}
      </div>
    );
  }

  if (isImage) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px', background: 'var(--orion-bg-panel, #0f172a)' }}>
        <img src={url} alt={fileName} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }} />
      </div>
    );
  }

  if (isVideo) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', padding: '24px', background: 'var(--orion-bg-panel, #0f172a)' }}>
        <video src={url} controls style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '8px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
          Your browser does not support the video tag.
        </video>
      </div>
    );
  }

  if (ext === 'csv' && content) {
    const lines = content.trim().split('\n');
    if (lines.length > 0) {
      const headers = lines[0].split(',');
      const rows = lines.slice(1).map(l => l.split(','));
      return (
        <div style={{ padding: '24px', height: '100%', overflow: 'auto', background: 'var(--orion-bg-panel, #0f172a)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', color: '#f8fafc' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #334155', background: '#1e293b' }}>
                {headers.map((h, i) => <th key={i} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#94a3b8' }}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #334155', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                  {row.map((c, j) => <td key={j} style={{ padding: '12px 16px' }}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }

  if (ext === 'json' && content) {
    let formatted = content;
    try {
      formatted = JSON.stringify(JSON.parse(content), null, 2);
    } catch(e) {}
    return (
      <div style={{ padding: '24px', height: '100%', overflow: 'auto', background: 'var(--orion-bg-panel, #0f172a)' }}>
        <pre style={{ margin: 0, padding: '20px', background: '#1e293b', borderRadius: '8px', color: '#a78bfa', fontSize: '13px', overflowX: 'auto', border: '1px solid #334155' }}>
          <code>{formatted}</code>
        </pre>
      </div>
    );
  }

  // Fallback for markdown, text, etc.
  return (
    <div style={{ padding: '40px', height: '100%', overflow: 'auto', background: 'var(--orion-bg-panel, #0f172a)' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', background: '#1e293b', padding: '32px', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)', color: '#f8fafc', lineHeight: 1.6, whiteSpace: 'pre-wrap', fontSize: '14px', border: '1px solid #334155' }}>
        {content || 'No content available.'}
      </div>
    </div>
  );
}
