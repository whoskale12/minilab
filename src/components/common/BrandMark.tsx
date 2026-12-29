import type { FC } from "react";
import { FlaskConical } from "lucide-react";

interface BrandMarkProps {
  compact?: boolean;
}

const BrandMark: FC<BrandMarkProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent ${compact ? "h-9 w-9" : "h-11 w-11"}`}
      >
        <FlaskConical
          className={compact ? "h-5 w-5" : "h-6 w-6"}
          aria-hidden="true"
        />
      </div>
      <span
        className={`font-bold tracking-tight text-ink ${compact ? "text-lg" : "text-2xl"}`}
      >
        MiniLab
      </span>
    </div>
  );
};

export default BrandMark;
