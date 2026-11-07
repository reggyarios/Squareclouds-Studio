// Keadaan kosong (tabel / kartu tanpa data).
import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  // Versi rapat untuk baris tabel / kartu kecil.
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  compact = false,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${compact ? "gap-2 py-7" : "gap-3 py-12"} ${className}`}
    >
      <span
        className={`flex items-center justify-center rounded-2xl bg-brand-600/10 text-brand-600 ${compact ? "h-9 w-9" : "h-12 w-12"}`}
      >
        <Icon size={compact ? 16 : 18} aria-hidden="true" />
      </span>
      <p className="text-sm font-bold text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm text-ink-muted">{description}</p>}
      {action}
    </div>
  );
}
