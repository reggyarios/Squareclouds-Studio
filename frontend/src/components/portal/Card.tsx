// Kartu portal: putih dengan border --border, radius 2xl, bayangan sangat
// lembut. glass = .glass-panel landing (untuk di atas latar biru/gambar),
// brand = gradien biru dengan teks putih (angka yang disorot).
import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & { glass?: boolean; brand?: boolean };

export function Card({
  glass = false,
  brand = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  const base = glass
    ? "glass-panel rounded-3xl"
    : brand
      ? "overflow-hidden rounded-2xl bg-linear-to-br from-brand-600 to-brand-500 text-white shadow-brand"
      : "overflow-hidden rounded-2xl border border-border bg-surface shadow-soft";
  return (
    <div className={`${base} ${className}`} {...rest}>
      {children}
    </div>
  );
}

type CardHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  // Tombol / filter di kanan judul.
  actions?: ReactNode;
  className?: string;
};

export function CardHeader({ title, description, actions, className = "" }: CardHeaderProps) {
  return (
    <div
      className={`flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 md:px-6 ${className}`}
    >
      <div className="min-w-0">
        <h3 className="font-heading text-lg font-extrabold tracking-tight text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`p-5 md:p-6 ${className}`}>{children}</div>;
}
