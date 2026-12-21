import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3600);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto animate-toast-in"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3 rounded-xl border border-[#252B38] bg-[#1C2230] px-4 py-3 shadow-2xl">
        {isSuccess ? (
          <CheckCircle2 className="h-4 w-4 text-[#22C55E] shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="h-4 w-4 text-[#EF4444] shrink-0" aria-hidden="true" />
        )}
        <p className="text-[13px] font-medium text-[#F8FAFC] flex-1">
          {toast.message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="inline-flex h-6 w-6 items-center justify-center rounded text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
