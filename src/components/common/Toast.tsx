import type { FC } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { ToastItem, ToastType } from "../../types";

interface ToastProps {
  items: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_STYLES: Record<ToastType, string> = {
  success: "bg-success-bg text-success-text border-success-text/20",
  error: "bg-danger-bg text-danger-text border-danger-text/20",
  info: "bg-accent-soft text-accent border-accent/20",
};

const ToastIcon: FC<{ type: ToastType }> = ({ type }) => {
  if (type === "success") {
    return <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />;
  }
  if (type === "error") {
    return <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />;
  }
  return <Info className="h-5 w-5 shrink-0" aria-hidden="true" />;
};

const Toast: FC<ToastProps> = ({ items, onDismiss }) => {
  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5"
    >
      {items.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === "error" ? "alert" : "status"}
          className={`animate-toast-in pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-md ${TOAST_STYLES[toast.type]}`}
        >
          <ToastIcon type={toast.type} />
          <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Tutup notifikasi"
            className="-my-1.5 -mr-1.5 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toast;
