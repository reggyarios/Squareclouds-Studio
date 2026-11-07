// Tabel portal: header huruf kapital kecil (text-ink-muted), baris hover,
// angka (numeric) rata kanan dengan tabular-nums. dense = padding rapat untuk
// tabel di dalam modal.
import { createContext, useContext, type ReactNode, type TdHTMLAttributes } from "react";
import { EmptyState } from "./EmptyState";

const DenseContext = createContext(false);

type Align = "left" | "center" | "right";
const ALIGN: Record<Align, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

type TableProps = { dense?: boolean; className?: string; children: ReactNode };

export function Table({ dense = false, className = "", children }: TableProps) {
  return (
    <DenseContext value={dense}>
      <div className={`table-scroll overflow-x-auto ${className}`}>
        <table className="w-full text-left text-sm text-ink">{children}</table>
      </div>
    </DenseContext>
  );
}

export function THead({ children }: { children: ReactNode }) {
  return <thead className="border-b border-border bg-surface-muted">{children}</thead>;
}

export function TBody({ className = "", children }: { className?: string; children: ReactNode }) {
  return <tbody className={className}>{children}</tbody>;
}

export function TFoot({ children }: { children: ReactNode }) {
  return <tfoot className="border-t-2 border-border bg-surface-muted">{children}</tfoot>;
}

type CellProps = Omit<TdHTMLAttributes<HTMLTableCellElement>, "align"> & {
  align?: Align;
  // Angka/uang: rata kanan, tabular-nums, tidak dipotong baris.
  numeric?: boolean;
};

// Sel pertama/terakhir sejajar dengan padding CardHeader (px-5 md:px-6).
const cellPadding = (dense: boolean) =>
  dense
    ? "px-3 py-2.5 first:pl-4 last:pr-4"
    : "px-3 py-3.5 first:pl-5 last:pr-5 md:px-4 md:first:pl-6 md:last:pr-6";

export function TH({
  align = "left",
  numeric = false,
  className = "",
  children,
  ...rest
}: CellProps) {
  const dense = useContext(DenseContext);
  return (
    <th
      scope="col"
      className={`${cellPadding(dense)} whitespace-nowrap text-xs font-bold uppercase tracking-wide text-ink-muted ${numeric ? "text-right" : ALIGN[align]} ${className}`}
      {...rest}
    >
      {children}
    </th>
  );
}

type TRProps = { hover?: boolean; className?: string; children: ReactNode };

export function TR({ hover = true, className = "", children }: TRProps) {
  return (
    <tr
      className={`border-b border-border last:border-b-0 ${hover ? "transition-colors hover:bg-brand-600/[0.04]" : ""} ${className}`}
    >
      {children}
    </tr>
  );
}

export function TD({
  align = "left",
  numeric = false,
  className = "",
  children,
  ...rest
}: CellProps) {
  const dense = useContext(DenseContext);
  return (
    <td
      className={`${cellPadding(dense)} ${numeric ? "whitespace-nowrap text-right tabular-nums" : ALIGN[align]} ${className}`}
      {...rest}
    >
      {children}
    </td>
  );
}

/** Baris kosong selebar tabel. */
export function TableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4">
        <EmptyState compact title={children} />
      </td>
    </tr>
  );
}
