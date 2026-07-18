'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

export interface InvestigationStep {
  step: string;
  status: 'done' | 'error' | 'skipped';
  detail?: string;
}

export interface InvestigationState {
  isRunning: boolean;
  wellId: string | null;
  question: string | null;
  steps: InvestigationStep[];
  answerText: string | null;
  verdict: Record<string, unknown> | null;
  modelUsed: string | null;
  error: string | null;
  investigationId: number | null;
}

interface InvestigationContextType {
  state: InvestigationState;
  startInvestigation: (question: string, wellId: string, token: string, image?: File, document?: File) => void;
  reset: () => void;
}

const INITIAL_STATE: InvestigationState = {
  isRunning: false,
  wellId: null,
  question: null,
  steps: [],
  answerText: null,
  verdict: null,
  modelUsed: null,
  error: null,
  investigationId: null,
};

const InvestigationContext = createContext<InvestigationContextType>({
  state: INITIAL_STATE,
  startInvestigation: () => {},
  reset: () => {},
});

export function InvestigationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InvestigationState>(INITIAL_STATE);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  const startInvestigation = useCallback((question: string, wellId: string, token: string, image?: File, document?: File) => {
    setState({
      isRunning: true,
      wellId,
      question,
      steps: [],
      answerText: null,
      verdict: null,
      modelUsed: null,
      error: null,
      investigationId: null,
    });

    const formData = new FormData();
    formData.append('question', question);
    formData.append('well_id', wellId);
    if (image) formData.append('image', image);
    if (document) formData.append('document', document);

    const url = `http://localhost:8080/api/v1/investigate?token=${encodeURIComponent(token)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    fetch(url, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    }).then(async (response) => {
      clearTimeout(timeoutId);
      if (!response.ok) {
         if (response.status === 503) throw new Error('AI service is temporarily unavailable. Please try again.');
         throw new Error(`HTTP ${response.status}`);
      }
      if (!response.body) throw new Error('No response body');
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? ''; // Keep the incomplete line in the buffer
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              setState((prev) => {
                if (data.step === 'recommendation_ready') {
                  return {
                    ...prev,
                    isRunning: false,
                    steps: [...prev.steps, { step: data.step, status: data.status }],
                    answerText: data.answer_text ?? null,
                    verdict: data.verdict ?? null,
                    modelUsed: data.model_used ?? null,
                  };
                }
                if (data.step === 'error') {
                  return { ...prev, isRunning: false, error: data.detail ?? 'Unknown error' };
                }
                if (data.step === 'persisted') {
                  return { ...prev, investigationId: data.investigation_id };
                }
                return {
                  ...prev,
                  steps: [...prev.steps, {
                    step: data.step,
                    status: data.status,
                    detail: data.detail,
                  }],
                };
              });
            } catch {
              // ignore parse errors
            }
          }
        }
      }
    }).catch((err) => {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
        setState((prev) => ({ ...prev, isRunning: false, error: 'Request timed out after 45 seconds.' }));
      } else {
        setState((prev) => ({ ...prev, isRunning: false, error: err.message ?? 'SSE connection lost' }));
      }
    });
  }, []);

  return (
    <InvestigationContext.Provider value={{ state, startInvestigation, reset }}>
      {children}
    </InvestigationContext.Provider>
  );
}

export function useInvestigation() {
  return useContext(InvestigationContext);
}
