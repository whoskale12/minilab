import type { FC } from "react";
import { AlertTriangle, CheckCircle2, Clock, RotateCcw } from "lucide-react";

export type StatusBadgeVariant =
  | "baik"
  | "tersedia"
  | "dipinjam"
  | "menunggu"
  | "rusak"
  | "habis"
  | "kembali"
  | "role";

interface StatusBadgeProps {
  variant: StatusBadgeVariant;
  label: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, string> = {
  baik: "bg-success-bg text-success-text",
  tersedia: "bg-success-bg text-success-text",
  dipinjam: "bg-warning-bg text-warning-text",
  menunggu: "bg-warning-bg text-warning-text",
  rusak: "bg-danger-bg text-danger-text",
  habis: "bg-danger-bg text-danger-text",
  kembali: "bg-accent-soft text-accent",
  role: "bg-accent-soft text-accent",
};

const StatusIcon: FC<{ variant: StatusBadgeVariant }> = ({ variant }) => {
  if (variant === "baik" || variant === "tersedia") {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (variant === "dipinjam" || variant === "menunggu") {
    return <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (variant === "rusak" || variant === "habis") {
    return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  if (variant === "kembali") {
    return <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
  return null;
};

const StatusBadge: FC<StatusBadgeProps> = ({ variant, label }) => {
  return (
    <span
      aria-label={label}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${VARIANT_CLASSES[variant]}`}
    >
      <StatusIcon variant={variant} />
      {label}
    </span>
  );
};

export default StatusBadge;
