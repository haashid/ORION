'use client';

import React, { useState, useRef, useEffect } from 'react';

interface SwarmDebateProps {
  token: string;
}

export default function SwarmDebate({ token }: SwarmDebateProps) {
  const [scenario, setScenario] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [isSwarming, setIsSwarming] = useState(false);

  const [reservoirText, setReservoirText] = useState('');
  const [drillingText, setDrillingText] = useState('');
  const [hseText, setHseText] = useState('');
  const [executiveText, setExecutiveText] = useState('');
  const [status, setStatus] = useState('');

  const [hasStarted, setHasStarted] = useState(false);

  const handleRunSwarm = async () => {
    if (!scenario.trim()) return;
    
    setHasStarted(true);
    setIsSwarming(true);
    setReservoirText('');
    setDrillingText('');
    setHseText('');
    setExecutiveText('');
    setStatus('Initializing Agents...');

    const formData = new FormData();
    formData.append('scenario', scenario);
    if (imageFile) formData.append('image', imageFile);
    if (docFile) formData.append('document', docFile);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
      const response = await fetch(`${apiUrl}/api/v1/swarm?token=${encodeURIComponent(token)}`, {
        method: 'POST',
        body: formData,
      });

      if (!response.body) throw new Error('No body returned from stream');
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? ''; // Keep incomplete part in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.replace('data: ', '').trim();
            if (!dataStr) continue;
            
            try {
              const event = JSON.parse(dataStr);
              if (event.step === 'status') {
                setStatus(event.message);
              } else if (event.step === 'agent_token') {
                if (event.agent === 'reservoir') setReservoirText(prev => prev + event.token);
                else if (event.agent === 'drilling') setDrillingText(prev => prev + event.token);
                else if (event.agent === 'hse') setHseText(prev => prev + event.token);
                else if (event.agent === 'executive') setExecutiveText(prev => prev + event.token);
              } else if (event.step === 'swarm_complete') {
                setExecutiveText(event.executive_summary);
                setIsSwarming(false);
                setStatus('Debate Concluded.');
              } else if (event.step === 'error') {
                setStatus(`Error: ${event.detail}`);
                setIsSwarming(false);
              }
            } catch (e) {
              console.error("Failed to parse SSE line", e);
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
      setStatus('Failed to connect to swarm.');
      setIsSwarming(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Input Area */}
      <div style={styles.inputCard}>
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ margin: 0, color: 'var(--orion-text-primary)' }}>Scenario Configuration</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: 12, color: 'var(--orion-text-muted)' }}>
            Provide a "What-If" scenario. You can optionally attach multimodal data (images or PDFs) to give context to the agents.
          </p>
        </div>

        <textarea
          style={styles.textArea}
          placeholder="e.g. What if we increase the injection pressure in 15/9-F-12 by 500 psi?"
          value={scenario}
          onChange={(e) => setScenario(e.target.value)}
          disabled={isSwarming}
        />

        <div style={styles.controlsRow}>
          <div style={styles.fileInputs}>
            <label style={styles.fileLabel}>
              📷 {imageFile ? imageFile.name : 'Attach Image'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} disabled={isSwarming} />
            </label>
            <label style={styles.fileLabel}>
              📄 {docFile ? docFile.name : 'Attach Document (PDF)'}
              <input type="file" accept=".pdf" style={{ display: 'none' }} onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} disabled={isSwarming} />
            </label>
          </div>
          
          <button 
            style={{ ...styles.runBtn, opacity: (!scenario || isSwarming) ? 0.5 : 1 }} 
            onClick={handleRunSwarm}
            disabled={!scenario || isSwarming}
          >
            {isSwarming ? 'Running Swarm...' : 'Run Swarm Simulation'}
          </button>
        </div>
        {status && <div style={{ marginTop: 12, fontSize: 12, color: 'var(--orion-blue)' }}>Status: {status}</div>}
      </div>

      {/* Debate Area */}
      {hasStarted && (
        <div style={styles.debateContainer}>
          <div style={styles.agentsGrid}>
            <div style={styles.agentCard}>
              <div style={{ ...styles.agentHeader, borderColor: '#3b82f6' }}>Reservoir Engineer</div>
              <div style={{...styles.agentBody, whiteSpace: 'pre-wrap'}}>{reservoirText || 'Waiting...'}</div>
            </div>
            <div style={styles.agentCard}>
              <div style={{ ...styles.agentHeader, borderColor: '#f59e0b' }}>Drilling Engineer</div>
              <div style={{...styles.agentBody, whiteSpace: 'pre-wrap'}}>{drillingText || 'Waiting...'}</div>
            </div>
            <div style={styles.agentCard}>
              <div style={{ ...styles.agentHeader, borderColor: '#10b981' }}>HSE Officer</div>
              <div style={{...styles.agentBody, whiteSpace: 'pre-wrap'}}>{hseText || 'Waiting...'}</div>
            </div>
          </div>

          <div style={styles.executiveCard}>
            <div style={{ ...styles.agentHeader, borderColor: '#8b5cf6', background: 'rgba(139, 92, 246, 0.1)' }}>
              Executive Summary (Asset Manager)
            </div>
            <div style={{...styles.agentBody, whiteSpace: 'pre-wrap'}}>{executiveText || (isSwarming ? 'Waiting for domain reports...' : '')}</div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 20, height: '100%' },
  inputCard: {
    background: 'var(--orion-bg-panel)',
    border: '1px solid var(--orion-border)',
    borderRadius: 12,
    padding: 20,
    boxShadow: 'var(--orion-shadow)',
  },
  textArea: {
    width: '100%',
    minHeight: 80,
    background: 'var(--orion-bg-input)',
    border: '1px solid var(--orion-border)',
    borderRadius: 8,
    padding: 12,
    color: 'var(--orion-text-primary)',
    fontFamily: 'inherit',
    fontSize: 14,
    resize: 'vertical',
    marginBottom: 16,
    outline: 'none',
  },
  controlsRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  fileInputs: { display: 'flex', gap: 12 },
  fileLabel: {
    background: 'var(--orion-bg-header)',
    border: '1px dashed var(--orion-border)',
    padding: '8px 12px',
    borderRadius: 6,
    fontSize: 12,
    color: 'var(--orion-text-secondary)',
    cursor: 'pointer',
    maxWidth: 200,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  },
  runBtn: {
    background: 'var(--orion-data-blue)',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 8,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  debateContainer: { display: 'flex', flexDirection: 'column', gap: 20, flex: 1, minHeight: 0, overflowY: 'auto' },
  agentsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 },
  agentCard: {
    background: 'var(--orion-bg-panel)',
    border: '1px solid var(--orion-border)',
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden'
  },
  agentHeader: {
    padding: '10px 16px',
    borderBottom: '2px solid transparent',
    background: 'var(--orion-bg-header)',
    fontSize: 13,
    fontWeight: 700,
    color: 'var(--orion-text-primary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
  },
  agentBody: {
    padding: 16,
    fontSize: 13,
    color: 'var(--orion-text-secondary)',
    lineHeight: 1.5,
    maxHeight: 400,
    overflowY: 'auto'
  },
  executiveCard: {
    background: 'var(--orion-bg-panel)',
    border: '1px solid var(--orion-border)',
    borderRadius: 8,
    overflow: 'hidden'
  }
};
