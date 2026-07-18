'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { askQuestion, VerdictResult } from '../../lib/api';
import StrataEmptyState from './StrataEmptyState';
import VerdictBadge from './VerdictBadge';
import { useToast } from './ToastContext';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';
import { useVault } from '../../lib/VaultContext';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  verdict?: VerdictResult | null;
  modelUsed?: string;
  timestamp: string; // Changed to string for easier JSON serialization
}

interface ChatBoxProps {
  token: string;
  wellId?: string;
  modelOverride?: string;
  agentName?: string;
  apiEndpoint?: string;
  hideHeader?: boolean;
  transparentMode?: boolean;
}

export default function ChatBox({ token, wellId = '', modelOverride = '', agentName, apiEndpoint = '/ask', hideHeader = false, transparentMode = false }: ChatBoxProps) {
  const { toast } = useToast() || {};
  const { lang } = useOrionStore();
  const t = useTranslation(lang);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const { currentPath } = useVault();

  const storageKey = `orion_chat_${agentName ?? 'global'}_${wellId || 'all'}`;

  // Load chat history
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setMessages(JSON.parse(stored));
      } else {
        setMessages([]);
      }
    } catch (e) {
      console.error('Failed to parse chat history', e);
      setMessages([]);
    }
  }, [storageKey]);

  // Save chat history on update
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, storageKey]);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const resp = await askQuestion(text, token, wellId || undefined, modelOverride || undefined, imageFile || undefined, docFile || undefined, currentPath, apiEndpoint);
      
      // Clear attachments after successful send
      setImageFile(null);
      setDocFile(null);
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: resp.answer_text,
        verdict: resp.verdict,
        modelUsed: resp.model_used,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      toast?.({ message: 'Response received', type: 'success' });
    } catch (e: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: e instanceof Error ? `Error: ${e.message}` : 'Request failed. Is the backend running?',
          timestamp: new Date().toISOString(),
        },
      ]);
      toast?.({ message: 'Message failed to send', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [input, loading, token, wellId, modelOverride]);

  return (
    <div className="telemetry-panel" style={{...styles.container, ...(transparentMode ? {background: 'transparent', border: 'none'} : {})}}>
      {transparentMode && (
        <style dangerouslySetInnerHTML={{__html: `
          #chat-input::placeholder {
            color: rgba(255, 255, 255, 0.6) !important;
          }
        `}} />
      )}
      {!hideHeader && (
        <div style={styles.header}>
          <span style={styles.title}>{agentName ?? 'Engineering Chat'}</span>
          <span style={styles.subtitle}>{t('chat.subtitle')}</span>
        </div>
      )}

      {/* Message list */}
      <div style={styles.messageList} id="chat-messages">
        {messages.length === 0 && (
          transparentMode ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.7 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <span style={{ fontSize: 24 }}>🧠</span>
              </div>
              <h2 style={{ fontSize: 18, color: '#fff', margin: '0 0 8px 0', fontWeight: 600 }}>Omniscient Assistant</h2>
              <p style={{ color: '#94a3b8', fontSize: 13, textAlign: 'center', maxWidth: 300, margin: 0, lineHeight: 1.5 }}>
                Ask anything. Responses are grounded in live enterprise telemetry, documents, and physics models.
              </p>
            </div>
          ) : (
            <StrataEmptyState
              accent="Physics-gated chat"
              title={t('chat.empty.title')}
              body={t('chat.empty.body')}
            />
          )
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              ...styles.messageRow,
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div
              style={{
                ...styles.bubble,
                ...(msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant),
                ...(transparentMode ? { 
                  background: msg.role === 'user' ? 'rgba(99, 102, 241, 0.4)' : 'rgba(255, 255, 255, 0.15)', 
                  backdropFilter: 'blur(10px)', 
                  borderColor: msg.role === 'user' ? 'rgba(99, 102, 241, 0.5)' : 'rgba(255, 255, 255, 0.2)' 
                } : {})
              }}
            >
              <p style={{...styles.bubbleText, ...(transparentMode ? { color: '#ffffff' } : {})}}>{msg.text}</p>

              {/* Verdict badge for assistant messages */}
              {msg.verdict && (
                <div style={styles.verdictRow}>
                  <VerdictBadge status={msg.verdict.status} compact />
                  <span style={styles.verdictPhysics}>
                    P50: {msg.verdict.physics_p50?.toFixed(1)} | Range: {msg.verdict.physics_p10?.toFixed(1)}–{msg.verdict.physics_p90?.toFixed(1)}
                  </span>
                </div>
              )}
              {msg.verdict?.explanation && (
                <p style={styles.verdictExplanation}>{msg.verdict.explanation}</p>
              )}

              {/* Model used */}
              {msg.modelUsed && (
                <span style={styles.modelTag}>via {msg.modelUsed}</span>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ ...styles.messageRow, justifyContent: 'flex-start' }}>
            <div style={{ ...styles.bubble, ...styles.bubbleAssistant, ...styles.typingBubble }}>
              <span style={styles.dot} />
              <span style={styles.dot} />
              <span style={styles.dot} />
            </div>
          </div>
        )}
      </div>

      {/* Attachments preview row */}
      {(imageFile || docFile) && (
        <div style={styles.attachmentsPreview}>
          {imageFile && (
            <div style={styles.attachmentChip}>
              🖼️ {imageFile.name}
              <button style={styles.removeBtn} onClick={() => setImageFile(null)}>×</button>
            </div>
          )}
          {docFile && (
            <div style={styles.attachmentChip}>
              📎 {docFile.name}
              <button style={styles.removeBtn} onClick={() => setDocFile(null)}>×</button>
            </div>
          )}
        </div>
      )}

      {/* Input row */}
      <div style={{...styles.inputRow, ...(transparentMode ? {background: 'rgba(0,0,0,0.2)', borderTop: '1px solid rgba(255,255,255,0.1)'} : {})}}>
        {wellId && (
          <span style={styles.wellTag} title="Active well context">
            📍 {wellId}
          </span>
        )}
        {currentPath && currentPath !== '/' && (
          <span style={styles.vaultTag} title="Vault project context">
            📂 {currentPath.split('/').pop()}
          </span>
        )}
        
        <input
          type="file"
          id="image-upload"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files?.[0]) setImageFile(e.target.files[0]); }}
        />
        <button style={styles.iconBtn} onClick={() => document.getElementById('image-upload')?.click()} title="Attach Image">
          🖼️
        </button>
        
        <input
          type="file"
          id="doc-upload"
          accept=".pdf,.csv,.txt"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files?.[0]) setDocFile(e.target.files[0]); }}
        />
        <button style={styles.iconBtn} onClick={() => document.getElementById('doc-upload')?.click()} title="Attach Document">
          📎
        </button>

        <input
          id="chat-input"
          style={{...styles.input, ...(transparentMode ? {
            background: 'rgba(255,255,255,0.1)', 
            borderColor: 'rgba(255,255,255,0.2)',
            color: '#ffffff'
          } : {})}}
          type="text"
          placeholder={t('chat.placeholder')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
          disabled={loading}
        />
        <button
          id="chat-send-btn"
          style={{
            ...styles.sendBtn,
            opacity: loading || !input.trim() ? 0.5 : 1,
          }}
          onClick={sendMessage}
          disabled={loading || !input.trim()}
        >
          {loading ? '⟳' : '↑'}
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    gap: 0,
  },
  header: {
    padding: '12px 16px',
    borderBottom: '1px solid var(--orion-border)',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    flexShrink: 0,
  },
  title: { fontSize: 13, fontWeight: 700, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: '0.06em' },
  subtitle: { fontSize: 10, color: 'var(--orion-text-secondary)' },
  messageList: {
    flex: 1,
    overflowY: 'auto',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  messageRow: { display: 'flex' },
  bubble: {
    maxWidth: '82%',
    borderRadius: 10,
    padding: '10px 13px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  bubbleUser: {
    background: 'var(--orion-indigo-dim)',
    border: '1px solid var(--orion-indigo-border)',
    borderBottomRightRadius: 3,
  },
  bubbleAssistant: {
    background: 'var(--orion-bg-input)',
    border: '1px solid var(--orion-border)',
    borderBottomLeftRadius: 3,
  },
  bubbleText: { fontSize: 13, color: 'var(--orion-text-primary)', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-wrap' },
  verdictRow: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  verdictPhysics: { fontSize: 10, color: 'var(--orion-text-muted)', fontFamily: 'var(--orion-font-mono)' },
  verdictExplanation: { fontSize: 11, color: 'var(--orion-text-secondary)', lineHeight: 1.5, margin: 0 },
  modelTag: { fontSize: 10, color: 'var(--orion-text-secondary)' },
  typingBubble: {
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
    padding: '12px 16px',
    minWidth: 56,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: 'var(--orion-text-muted)',
    display: 'inline-block',
    animation: 'pulse 1.4s ease infinite',
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    padding: '10px 12px',
    borderTop: '1px solid var(--orion-border)',
    alignItems: 'center',
    flexShrink: 0,
    background: 'var(--orion-bg-header)',
  },
  wellTag: {
    fontSize: 10,
    color: 'var(--orion-indigo)',
    background: 'var(--orion-indigo-dim)',
    border: '1px solid rgba(99,102,241,0.25)',
    borderRadius: 4,
    padding: '3px 7px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  vaultTag: {
    fontSize: 10,
    color: 'var(--orion-green)',
    background: 'var(--orion-green-dim)',
    border: '1px solid rgba(16,185,129,0.25)',
    borderRadius: 4,
    padding: '3px 7px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 8,
    background: 'var(--orion-bg-input)',
    border: '1px solid var(--orion-border)',
    color: 'var(--orion-text-primary)',
    fontSize: 13,
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    border: 'none',
    background: 'linear-gradient(135deg, var(--orion-indigo), var(--orion-indigo-light))',
    color: '#fff',
    fontSize: 16,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s',
    flexShrink: 0,
  },
  iconBtn: {
    background: 'transparent',
    border: '1px solid var(--orion-border)',
    borderRadius: '6px',
    color: 'var(--orion-text-secondary)',
    cursor: 'pointer',
    padding: '4px 8px',
    fontSize: '14px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background 0.2s',
  },
  attachmentsPreview: {
    display: 'flex',
    gap: '8px',
    padding: '8px 12px',
    borderTop: '1px solid var(--orion-border)',
    background: 'rgba(15,23,42,0.9)',
    flexWrap: 'wrap',
  },
  attachmentChip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'var(--orion-bg-panel)',
    border: '1px solid var(--orion-border)',
    padding: '4px 10px',
    borderRadius: '12px',
    fontSize: '12px',
    color: 'var(--orion-text-primary)',
  },
  removeBtn: {
    background: 'transparent',
    border: 'none',
    color: 'var(--orion-text-muted)',
    cursor: 'pointer',
    fontSize: '14px',
    lineHeight: 1,
    padding: '0 0 2px 2px',
  },
};
