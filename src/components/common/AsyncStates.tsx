import type { FC, ReactNode } from "react";
import { AlertCircle, Inbox, Loader2, RefreshCw } from "lucide-react";
import Button from "./Button";

export const LoadingState: FC<{ message?: string }> = ({
  message = "Memuat data...",
}) => (
  <div
    role="status"
    className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-6 py-12 text-center"
  >
    <Loader2 className="h-6 w-6 animate-spin text-accent" aria-hidden="true" />
    <p className="text-sm font-medium text-ink-muted">{message}</p>
  </div>
);

export const ErrorState: FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div
    role="alert"
    className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-danger-text/20 bg-danger-bg px-6 py-10 text-center"
  >
    <AlertCircle className="h-6 w-6 text-danger-text" aria-hidden="true" />
    <div className="max-w-md space-y-1">
      <p className="text-sm font-semibold text-danger-text">
        Gagal memuat data
      </p>
      <p className="text-sm text-danger-text/90">{message}</p>
    </div>
    {onRetry && (
      <div className="pt-1">
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Coba lagi
        </Button>
      </div>
    )}
  </div>
);

export const EmptyState: FC<{
  title: string;
  description: string;
  action?: ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-surface px-6 py-12 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
      <Inbox className="h-5 w-5" aria-hidden="true" />
    </div>
    <div className="max-w-sm space-y-1">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="text-sm text-ink-muted">{description}</p>
    </div>
    {action && <div className="pt-1">{action}</div>}
  </div>
);
