// Badge status. Pemetaan status konten Pathway & status akun ada di sini supaya
// semua halaman memakai warna yang sama.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "danger" | "neutral" | "brand";

const TONE: Record<BadgeTone, { badge: string; dot: string }> = {
  success: { badge: "bg-success/10 text-success ring-success/20", dot: "bg-success" },
  warning: { badge: "bg-warning/10 text-warning ring-warning/20", dot: "bg-warning" },
  danger: { badge: "bg-danger/10 text-danger ring-danger/20", dot: "bg-danger" },
  neutral: { badge: "bg-ink/5 text-ink-muted ring-ink/10", dot: "bg-ink-muted" },
  brand: { badge: "bg-brand-600/10 text-brand-700 ring-brand-600/20", dot: "bg-brand-600" },
};

type BadgeProps = {
  tone?: BadgeTone;
  icon?: LucideIcon;
  // Titik warna di depan teks (mis. status akun).
  dot?: boolean;
  // false = teks apa adanya (nama, persentase), bukan huruf kapital kecil.
  caps?: boolean;
  className?: string;
  children: ReactNode;
};

export function Badge({
  tone = "neutral",
  icon: Icon,
  dot = false,
  caps = true,
  className = "",
  children,
}: BadgeProps) {
  const style = TONE[tone];
  const text = caps ? "text-[11px] font-bold uppercase tracking-wide" : "text-xs font-semibold";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 ring-1 ring-inset ${text} ${style.badge} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />}
      {Icon && <Icon size={14} aria-hidden="true" />}
      {children}
    </span>
  );
}

// Status konten dari Pathway.
const CONTENT_STATUS_TONE: Record<string, BadgeTone> = {
  Published: "success",
  "Pending Release": "warning",
  Submissions: "warning",
  "In Development": "neutral",
  Review: "neutral",
};

export function ContentStatusBadge({ status }: { status: string | null }) {
  return <Badge tone={CONTENT_STATUS_TONE[status ?? ""] ?? "neutral"}>{status || "-"}</Badge>;
}

// Status akun kreator.
export const ACCOUNT_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  Active: { label: "Aktif", tone: "success" },
  Inactive: { label: "Nonaktif", tone: "neutral" },
  Pending: { label: "Menunggu", tone: "warning" },
};

export function AccountStatusBadge({ status }: { status: string }) {
  const info = ACCOUNT_STATUS[status] ?? { label: status, tone: "neutral" as const };
  return (
    <Badge tone={info.tone} dot>
      {info.label}
    </Badge>
  );
}
