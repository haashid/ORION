'use client';

import React, { useRef, useState, useCallback } from 'react';
import { Image, Paperclip, Mic, AlertTriangle, Volume2, Square } from 'lucide-react';
import VerdictBadge from './VerdictBadge';
import { useToast } from './ToastContext';
import { useTranslation } from '../../lib/translations';
import { useOrionStore } from '../../lib/store';

interface VoiceResponse {
  language_swap_pending?: boolean;
  detected_language?: string;
  transcribed_question?: string;
  message?: string;
  answer_text?: string | null;
  verdict?: Record<string, unknown> | null;
  model_used?: string | null;
  audio_response_path?: string | null;
  audio_size_bytes?: number;
}

interface VoiceButtonProps {
  wellId?: string;
  token: string;
  onResult?: (result: VoiceResponse) => void;
}

export default function VoiceButton({ wellId = '', token, onResult }: VoiceButtonProps) {
  const { toast } = useToast() || {};
  const { lang } = useOrionStore();
  const t = useTranslation(lang);
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [result, setResult] = useState<VoiceResponse | null>(null);
  const [history, setHistory] = useState<VoiceResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [docFile, setDocFile] = useState<File | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isStartingRef = useRef(false);

  const sendAudio = useCallback(async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice_clip.webm');
      formData.append('well_id', wellId);
      
      const historyToPass = history.map(item => ({
        q: item.transcribed_question,
        a: item.answer_text
      }));
      formData.append('chat_history', JSON.stringify(historyToPass));

      if (imageFile) formData.append('image', imageFile);
      if (docFile) formData.append('document', docFile);

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
      const resp = await fetch(`${apiUrl}/api/v1/voice`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
      const data: VoiceResponse = await resp.json();
      setResult(data);
      setHistory(prev => [...prev, data]);
      onResult?.(data);
      toast?.({ message: 'Voice processed successfully', type: 'success' });

      // Auto-play audio response if available
      if (data.audio_response_path && data.audio_size_bytes && data.audio_size_bytes > 0) {
        const audioUrl = `http://localhost:8080/api/v1/voice/audio?path=${encodeURIComponent(data.audio_response_path)}`;
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play().catch(() => {});
        }
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setError(msg);
      toast?.({ message: `Voice error: ${msg}`, type: 'error' });
    } finally {
      setProcessing(false);
    }
  }, [wellId, token, imageFile, docFile, onResult, toast]);

  const startRecording = useCallback(async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await sendAudio(blob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch (e) {
      setError('Microphone access denied');
    } finally {
      isStartingRef.current = false;
    }
  }, [wellId, token, sendAudio]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setRecording(false);
      setProcessing(true);
    }
  }, []);

  const toggleRecording = useCallback(() => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [recording, startRecording, stopRecording]);

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>{t('voice.title')}</span>
        <span style={styles.headerSub}>{t('voice.click_to_record')}</span>
      </div>

      {/* Attachments preview row */}
      {(imageFile || docFile) && (
        <div style={styles.attachmentsPreview}>
          {imageFile && (
            <div style={styles.attachmentChip}>
              <Image size={14} strokeWidth={1.5} style={{ flexShrink: 0 }} /> {imageFile.name}
              <button style={styles.removeBtn} onClick={() => setImageFile(null)}>×</button>
            </div>
          )}
          {docFile && (
            <div style={styles.attachmentChip}>
              <Paperclip size={14} strokeWidth={1.5} style={{ flexShrink: 0 }} /> {docFile.name}
              <button style={styles.removeBtn} onClick={() => setDocFile(null)}>×</button>
            </div>
          )}
        </div>
      )}

      {/* Attachment buttons */}
      <div style={styles.attachmentsRow}>
        <input
          type="file"
          id="voice-image-upload"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files?.[0]) setImageFile(e.target.files[0]); }}
        />
        <button style={styles.iconBtn} onClick={() => document.getElementById('voice-image-upload')?.click()} title="Attach Image">
          <Image size={14} strokeWidth={1.5} /> {t('voice.attach_image')}
        </button>
        
        <input
          type="file"
          id="voice-doc-upload"
          accept=".pdf,.csv,.txt"
          style={{ display: 'none' }}
          onChange={(e) => { if (e.target.files?.[0]) setDocFile(e.target.files[0]); }}
        />
        <button style={styles.iconBtn} onClick={() => document.getElementById('voice-doc-upload')?.click()} title="Attach Document">
          <Paperclip size={14} strokeWidth={1.5} /> {t('voice.attach_document')}
        </button>
      </div>

      {/* Record button */}
      <div style={styles.buttonRow}>
        <button
          id="voice-record-btn"
          style={{
            ...styles.recordBtn,
            borderRadius: 16,
            background: recording
              ? 'rgba(239,68,68,0.1)'
              : 'rgba(6, 182, 212, 0.1)',
            border: recording
              ? '1px solid rgba(239,68,68,0.4)'
              : '1px solid rgba(6, 182, 212, 0.4)',
            boxShadow: recording ? '0 0 30px rgba(239,68,68,0.3)' : 'none',
            transform: recording ? 'scale(1.05)' : 'scale(1)',
          }}
          onClick={toggleRecording}
          disabled={processing}
          aria-label={recording ? 'Click to stop recording' : 'Click to record'}
        >
          {processing ? <img src="/assets/waveform-loading.png" alt="" style={styles.waveformIcon} /> : recording ? <Square size={22} fill="var(--orion-red)" strokeWidth={1.5} color="var(--orion-red)" /> : <Mic size={28} strokeWidth={2} color="#06B6D4" />}
        </button>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={styles.btnLabel}>
            {processing ? t('voice.processing') : recording ? t('voice.recording_click_to_send') : t('voice.click_to_speak')}
          </span>
          {processing && (
            <span style={{ fontSize: '10px', color: 'var(--orion-text-muted)', marginTop: '2px' }}>
              {t('voice.first_boot')}
            </span>
          )}
        </div>
      </div>

      {result?.language_swap_pending && (
        <div style={styles.swapWarning}>
          <AlertTriangle size={20} strokeWidth={1.5} style={{ color: 'var(--orion-amber)', flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <div style={styles.swapTitle}>{t('voice.swap_required')}</div>
            <div style={styles.swapMsg}>{result.message || 'Switching languages, this may take up to a minute...'}</div>
            <div style={styles.progressBarWrapper}>
              <div style={styles.progressBarFill}></div>
            </div>
            {result.transcribed_question && (
              <div style={styles.swapTranscript}>Heard: &quot;{result.transcribed_question}&quot;</div>
            )}
          </div>
        </div>
      )}

      {/* Chat History */}
      {history.length > 0 && (
        <div style={styles.historyContainer}>
          {history.map((item, index) => (
            <div key={index} style={styles.resultBox}>
              {item.transcribed_question && (
                <div style={styles.transcript}>
                  <span style={styles.label}>{t('voice.transcribed')}</span>
                  <p style={styles.transcriptText}>&quot;{item.transcribed_question}&quot;</p>
                  {item.detected_language && <span style={styles.langBadge}>{item.detected_language.toUpperCase()}</span>}
                </div>
              )}

              {item.verdict && (
                <VerdictBadge status={item.verdict.status as string} />
              )}

              {item.answer_text && (
                <div style={styles.answerBox}>
                  <span style={styles.label}>{t('voice.answer')}</span>
                  <p style={styles.answerText}>{item.answer_text}</p>
                  {item.model_used && <span style={styles.modelTag}>via {item.model_used}</span>}
                </div>
              )}

              {item.audio_size_bytes && item.audio_size_bytes > 0 && (
                <div style={styles.audioInfo}>
                  <Volume2 size={14} strokeWidth={1.5} style={{ marginRight: 4 }} /> {t('voice.audio_response')} {(item.audio_size_bytes / 1024).toFixed(1)} KB
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {error && <div style={styles.errorBox}><AlertTriangle size={14} strokeWidth={1.5} style={{ marginRight: 6, flexShrink: 0 }} />{error}</div>}

      {/* Audio player controls */}
      {isPlaying && (
        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
                setIsPlaying(false);
              }
            }}
            style={{
              background: 'rgba(239,68,68,0.2)',
              border: '1px solid rgba(239,68,68,0.5)',
              color: 'var(--orion-red)',
              padding: '8px 16px',
              borderRadius: '24px',
              cursor: 'pointer',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'background 0.2s'
            }}
          >
            <Square size={14} fill="var(--orion-red)" strokeWidth={1.5} /> {t('voice.stop_ai_voice')}
          </button>
        </div>
      )}

      {/* Hidden audio player for TTS playback */}
      <audio 
        ref={audioRef} 
        style={{ display: 'none' }} 
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 14 },
  header: { display: 'flex', flexDirection: 'column', gap: 2 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: 'var(--orion-text-primary)', textTransform: 'uppercase', letterSpacing: 1 },
  headerSub: { fontSize: 11, color: 'var(--orion-text-muted)' },
  buttonRow: { display: 'flex', alignItems: 'center', gap: 16 },
  historyContainer: { display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' },
  recordBtn: {
    width: 64, height: 64, cursor: 'pointer',
    fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s ease', flexShrink: 0,
  },
  waveformIcon: { width: 42, height: 20, objectFit: 'contain' },
  btnLabel: { fontSize: 13, color: 'var(--orion-text-muted)' },
  swapWarning: {
    display: 'flex', gap: 10, background: 'var(--orion-amber-dim)', border: '1px solid rgba(245, 158, 11, 0.3)',
    borderRadius: 8, padding: '12px 14px',
  },
  swapIcon: { fontSize: 20, color: 'var(--orion-amber)', flexShrink: 0, marginTop: 2 },
  swapTitle: { fontWeight: 700, color: 'var(--orion-amber)', fontSize: 13, marginBottom: 4 },
  swapMsg: { color: 'var(--orion-amber)', fontSize: 12, lineHeight: 1.5 },
  progressBarWrapper: { width: '100%', height: '4px', background: 'var(--orion-amber-dim)', borderRadius: '2px', marginTop: '8px', overflow: 'hidden' },
  progressBarFill: { height: '100%', background: 'var(--orion-amber)', animation: 'progress-bar-fill 59s linear forwards' },
  swapTranscript: { marginTop: 6, fontSize: 11, color: 'var(--orion-text-muted)', fontStyle: 'italic' },
  resultBox: { display: 'flex', flexDirection: 'column', gap: 10 },
  transcript: { background: 'var(--orion-indigo-dim)', borderRadius: 8, padding: '10px 12px' },
  transcriptText: { margin: '4px 0', color: 'var(--orion-text-primary)', fontSize: 13, fontStyle: 'italic' },
  langBadge: { fontSize: 10, fontWeight: 700, color: 'var(--orion-indigo-light)', background: 'var(--orion-indigo-dim)', borderRadius: 4, padding: '1px 6px' },
  label: { fontSize: 10, fontWeight: 700, color: 'var(--orion-text-muted)', letterSpacing: 1 },
  verdictBadge: { alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, color: 'var(--orion-text-primary)', borderRadius: 4, padding: '3px 10px' },
  answerBox: { display: 'flex', flexDirection: 'column', gap: 4 },
  answerText: { margin: '4px 0', color: 'var(--orion-text-primary)', fontSize: 13, lineHeight: 1.6 },
  modelTag: { fontSize: 11, color: 'var(--orion-text-muted)' },
  audioInfo: { fontSize: 12, color: 'var(--orion-green)', background: 'var(--orion-green-dim)', borderRadius: 6, padding: '6px 10px' },
  errorBox: { background: 'var(--orion-red-dim)', border: '1px solid var(--orion-red)', borderRadius: 6, padding: '8px 12px', color: 'var(--orion-red)', fontSize: 13 },
  attachmentsRow: { display: 'flex', gap: 8, marginTop: 4 },
  iconBtn: {
    background: 'var(--orion-bg-input)',
    border: '1px solid var(--orion-border)',
    borderRadius: '6px',
    color: 'var(--orion-text-secondary)',
    cursor: 'pointer',
    padding: '6px 10px',
    fontSize: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    transition: 'background 0.2s',
  },
  attachmentsPreview: {
    display: 'flex',
    gap: '8px',
    padding: '8px',
    background: 'var(--orion-bg-card)',
    borderRadius: '8px',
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
