'use client';

import React, { useRef, useState, useCallback } from 'react';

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

const VERDICT_COLORS: Record<string, string> = {
  validated: '#22c55e',
  corrected: '#f59e0b',
  flagged: '#ef4444',
};

export default function VoiceButton({ wellId = '', token, onResult }: VoiceButtonProps) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<VoiceResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const startRecording = useCallback(async () => {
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
    }
  }, [wellId, token]);

  const stopRecording = useCallback(() => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
    setProcessing(true);
  }, []);

  const sendAudio = async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'voice_clip.webm');
      formData.append('well_id', wellId);

      const resp = await fetch('http://localhost:8080/api/v1/voice', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
      const data: VoiceResponse = await resp.json();
      setResult(data);
      onResult?.(data);

      // Auto-play audio response if available
      if (data.audio_response_path && data.audio_size_bytes && data.audio_size_bytes > 0) {
        const audioUrl = `http://localhost:8080/api/v1/voice/audio?path=${encodeURIComponent(data.audio_response_path)}`;
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.play().catch(() => {});
        }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>Voice Copilot</span>
        <span style={styles.headerSub}>Push &amp; Hold to Record</span>
      </div>

      {/* Record button */}
      <div style={styles.buttonRow}>
        <button
          id="voice-record-btn"
          style={{
            ...styles.recordBtn,
            background: recording
              ? 'radial-gradient(circle, #ef4444 0%, #b91c1c 100%)'
              : 'radial-gradient(circle, #6366f1 0%, #4f46e5 100%)',
            boxShadow: recording ? '0 0 30px rgba(239,68,68,0.5)' : '0 0 20px rgba(99,102,241,0.4)',
            transform: recording ? 'scale(1.1)' : 'scale(1)',
          }}
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
          disabled={processing}
          aria-label={recording ? 'Release to stop recording' : 'Hold to record'}
        >
          {processing ? '⟳' : recording ? '⬛' : '🎤'}
        </button>
        <span style={styles.btnLabel}>
          {processing ? 'Processing…' : recording ? 'Recording… Release to send' : 'Hold to speak'}
        </span>
      </div>

      {/* Swap warning */}
      {result?.language_swap_pending && (
        <div style={styles.swapWarning}>
          <span style={styles.swapIcon}>⚠</span>
          <div>
            <div style={styles.swapTitle}>Language Switch Required</div>
            <div style={styles.swapMsg}>{result.message}</div>
            {result.transcribed_question && (
              <div style={styles.swapTranscript}>Heard: &quot;{result.transcribed_question}&quot;</div>
            )}
          </div>
        </div>
      )}

      {/* Normal result */}
      {result && !result.language_swap_pending && (
        <div style={styles.resultBox}>
          {result.transcribed_question && (
            <div style={styles.transcript}>
              <span style={styles.label}>TRANSCRIBED</span>
              <p style={styles.transcriptText}>&quot;{result.transcribed_question}&quot;</p>
              <span style={styles.langBadge}>{result.detected_language?.toUpperCase()}</span>
            </div>
          )}

          {result.verdict && (
            <div style={{ ...styles.verdictBadge, background: VERDICT_COLORS[(result.verdict.status as string) || ''] || '#64748b' }}>
              {(result.verdict.status as string)?.toUpperCase()}
            </div>
          )}

          {result.answer_text && (
            <div style={styles.answerBox}>
              <span style={styles.label}>ANSWER</span>
              <p style={styles.answerText}>{result.answer_text}</p>
              {result.model_used && <span style={styles.modelTag}>via {result.model_used}</span>}
            </div>
          )}

          {result.audio_size_bytes && result.audio_size_bytes > 0 && (
            <div style={styles.audioInfo}>
              🔊 Audio response: {(result.audio_size_bytes / 1024).toFixed(1)} KB
            </div>
          )}
        </div>
      )}

      {error && <div style={styles.errorBox}>⚠ {error}</div>}

      {/* Hidden audio player for TTS playback */}
      <audio ref={audioRef} style={{ display: 'none' }} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: 14 },
  header: { display: 'flex', flexDirection: 'column', gap: 2 },
  headerTitle: { fontWeight: 700, fontSize: 13, color: '#e2e8f0', textTransform: 'uppercase', letterSpacing: 1 },
  headerSub: { fontSize: 11, color: '#64748b' },
  buttonRow: { display: 'flex', alignItems: 'center', gap: 16 },
  recordBtn: {
    width: 64, height: 64, borderRadius: '50%', border: 'none', cursor: 'pointer',
    fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.15s ease', flexShrink: 0,
  },
  btnLabel: { fontSize: 13, color: '#94a3b8' },
  swapWarning: {
    display: 'flex', gap: 10, background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.3)',
    borderRadius: 8, padding: '12px 14px',
  },
  swapIcon: { fontSize: 20, color: '#fbbf24', flexShrink: 0, marginTop: 2 },
  swapTitle: { fontWeight: 700, color: '#fbbf24', fontSize: 13, marginBottom: 4 },
  swapMsg: { color: '#fde68a', fontSize: 12, lineHeight: 1.5 },
  swapTranscript: { marginTop: 6, fontSize: 11, color: '#94a3b8', fontStyle: 'italic' },
  resultBox: { display: 'flex', flexDirection: 'column', gap: 10 },
  transcript: { background: 'rgba(99,102,241,0.08)', borderRadius: 8, padding: '10px 12px' },
  transcriptText: { margin: '4px 0', color: '#e2e8f0', fontSize: 13, fontStyle: 'italic' },
  langBadge: { fontSize: 10, fontWeight: 700, color: '#818cf8', background: 'rgba(99,102,241,0.2)', borderRadius: 4, padding: '1px 6px' },
  label: { fontSize: 10, fontWeight: 700, color: '#64748b', letterSpacing: 1 },
  verdictBadge: { alignSelf: 'flex-start', fontSize: 11, fontWeight: 700, color: '#fff', borderRadius: 4, padding: '3px 10px' },
  answerBox: { display: 'flex', flexDirection: 'column', gap: 4 },
  answerText: { margin: '4px 0', color: '#cbd5e1', fontSize: 13, lineHeight: 1.6 },
  modelTag: { fontSize: 11, color: '#475569' },
  audioInfo: { fontSize: 12, color: '#6ee7b7', background: 'rgba(16,185,129,0.08)', borderRadius: 6, padding: '6px 10px' },
  errorBox: { background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 6, padding: '8px 12px', color: '#fca5a5', fontSize: 13 },
};
