import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export function ToastList({ toasts }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => {
        const Icon =
          t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
        return (
          <div key={t.id} className={`toast toast-${t.type || 'success'}`}>
            <Icon size={18} style={{ flexShrink: 0 }} />
            <span>{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
