import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import type { ToastMessage } from '../types/afriearn';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-5 h-5 text-[#00A651] shrink-0" />,
          error: <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />,
          warning: <AlertTriangle className="w-5 h-5 text-[#FF8A00] shrink-0" />,
          info: <Info className="w-5 h-5 text-[#132238] shrink-0" />,
        };
        const borderMap = {
          success: 'border-[#00A651]/30',
          error: 'border-red-300',
          warning: 'border-[#FF8A00]/40',
          info: 'border-[#132238]/20',
        };
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-float-up flex items-start gap-3 rounded-2xl bg-white border ${borderMap[toast.type]} shadow-lg shadow-[#132238]/10 px-4 py-3.5 text-[#101613]`}
          >
            {iconMap[toast.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#132238] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#101613]/70 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 -m-1 rounded-lg text-[#101613]/40 hover:text-[#132238] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
