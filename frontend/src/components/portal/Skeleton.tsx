// Placeholder saat memuat (pengganti teks "Memuat...").
import type { ReactNode } from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-xl bg-ink/[0.07] ${className}`} />
  );
}

/** Bungkus area skeleton supaya pembaca layar tetap mendengar "Memuat". */
export function LoadingRegion({
  label = "Memuat",
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

/** Kartu berisi judul dan beberapa baris tabel. */
export function SkeletonTable({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-soft md:p-6">
      <Skeleton className="h-5 w-40" />
      <div className="mt-5 space-y-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

/** Deretan kartu angka ringkasan. */
export function SkeletonStats({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-surface p-5 shadow-soft">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-8 w-32" />
          <Skeleton className="mt-3 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}
