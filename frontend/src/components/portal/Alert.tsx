// Pesan status di halaman (sukses / gagal / peringatan / info).
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type AlertTone = "success" | "error" | "warning" | "info";

const TONE: Record<AlertTone, { className: string; icon: LucideIcon }> = {
  success: { className: "border-success/20 bg-success/10 text-success", icon: CircleCheck },
  error: { className: "border-danger/20 bg-danger/10 text-danger", icon: CircleAlert },
  warning: { className: "border-warning/20 bg-warning/10 text-warning", icon: TriangleAlert },
  info: { className: "border-brand-600/20 bg-brand-600/10 text-brand-700", icon: Info },
};

/** Jenis pesan halaman ("error", "warning", "info", lainnya = sukses) -> tone Alert. */
export const alertTone = (type: string): AlertTone =>
  type === "error" || type === "warning" || type === "info" ? type : "success";

type AlertProps = { tone?: AlertTone; className?: string; children: ReactNode };

export function Alert({ tone = "info", className = "", children }: AlertProps) {
  const { className: toneClass, icon: Icon } = TONE[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold leading-relaxed ${toneClass} ${className}`}
    >
      <Icon size={18} className="mt-px shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
