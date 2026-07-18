"use client";
/**
 * Toast notification context and hook.
 * Usage: wrap layout with <ToastProvider>, then const { toast } = useToast();
 * toast({ message: "Done!", type: "success" })
 */
import React, { createContext, useCallback, useContext, useState, useRef } from "react";
import { Check, X, AlertTriangle, Info } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (opts: { message: string; type?: ToastType; duration?: number }) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const TYPE_STYLES: Record<ToastType, { bg: string; border: string; Icon: React.ElementType }> = {
  success: { bg: "rgba(22,163,74,0.15)", border: "rgba(22,163,74,0.4)", Icon: Check },
  error:   { bg: "rgba(220,38,38,0.15)", border: "rgba(220,38,38,0.4)", Icon: X },
  warning: { bg: "rgba(217,119,6,0.15)", border: "rgba(217,119,6,0.4)", Icon: AlertTriangle },
  info:    { bg: "rgba(14,165,233,0.15)", border: "rgba(14,165,233,0.4)", Icon: Info },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);

  const toast = useCallback(
    ({
      message,
      type = "info",
      duration = 4000,
    }: {
      message: string;
      type?: ToastType;
      duration?: number;
    }) => {
      const id = `toast-${++counterRef.current}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container */}
      <div
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          zIndex: 9999,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          pointerEvents: "none",
        }}
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((t) => {
          const s = TYPE_STYLES[t.type];
          return (
            <div
              key={t.id}
              role="alert"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 18px",
                borderRadius: 10,
                border: `1px solid ${s.border}`,
                background: `${s.bg}`,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
                color: "var(--text-primary, var(--orion-text-primary))",
                fontSize: 13,
                fontFamily: "Inter, system-ui, sans-serif",
                maxWidth: 360,
                pointerEvents: "auto",
                animation: "toastSlideIn 0.25s ease-out",
              }}
            >              <s.Icon
                  size={15}
                  strokeWidth={2.5}
                  style={{
                    flexShrink: 0,
                    color: s.border,
                  }}
                />
              <span style={{ flex: 1 }}>{t.message}</span>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}
