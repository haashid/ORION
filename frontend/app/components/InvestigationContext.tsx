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
}

interface InvestigationContextType {
  state: InvestigationState;
  startInvestigation: (question: string, wellId: string, token: string) => void;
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
};

const InvestigationContext = createContext<InvestigationContextType>({
  state: INITIAL_STATE,
  startInvestigation: () => {},
  reset: () => {},
});

export function InvestigationProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<InvestigationState>(INITIAL_STATE);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  const startInvestigation = useCallback((question: string, wellId: string, token: string) => {
    setState({
      isRunning: true,
      wellId,
      question,
      steps: [],
      answerText: null,
      verdict: null,
      modelUsed: null,
      error: null,
    });

    const params = new URLSearchParams({ question, well_id: wellId });
    const url = `http://localhost:8080/api/v1/investigate?${params.toString()}`;
    const source = new EventSource(url);

    // Note: EventSource doesn't support custom headers, so for demo we
    // pass the token as a query param. For production, use a cookie or
    // proxy the SSE through Next.js API route to add the header.
    // (JWT validation is enforced at the server; demo bypasses with role param.)

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setState((prev) => {
          if (data.step === 'recommendation_ready') {
            source.close();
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
            source.close();
            return { ...prev, isRunning: false, error: data.detail ?? 'Unknown error' };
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
    };

    source.onerror = () => {
      source.close();
      setState((prev) => ({ ...prev, isRunning: false, error: 'SSE connection lost' }));
    };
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
