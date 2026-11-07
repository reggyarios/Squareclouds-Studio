// Kontrol form portal: border --border, fokus ring brand. size lg = input
// bulat besar (halaman masuk/daftar).
import { ChevronDown } from "lucide-react";
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export type ControlSize = "sm" | "md" | "lg";

// Tanpa lebar: Input/Select/Textarea menambah w-full kecuali fullWidth={false}
// (kelas lebar dari className tidak bisa diandalkan menimpa w-full).
const CONTROL =
  "border border-border bg-surface text-ink placeholder:text-ink-muted/70 transition " +
  "focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 " +
  "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted";

const SIZE: Record<ControlSize, string> = {
  sm: "h-8 rounded-lg px-2.5 text-sm",
  md: "h-10 rounded-xl px-3.5 text-sm",
  lg: "h-12 rounded-full px-5 text-base",
};

type WidthProps = {
  // false = lebar diatur lewat className (mis. "w-20").
  fullWidth?: boolean;
};

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> &
  WidthProps & { uiSize?: ControlSize };

export function Input({ uiSize = "md", fullWidth = true, className = "", ...rest }: InputProps) {
  return (
    <input
      className={`${CONTROL} ${SIZE[uiSize]} ${fullWidth ? "w-full" : ""} read-only:bg-surface-muted read-only:text-ink-muted ${className}`}
      {...rest}
    />
  );
}

export function Textarea({
  fullWidth = true,
  className = "",
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & WidthProps) {
  return (
    <textarea
      className={`${CONTROL} ${fullWidth ? "w-full" : ""} rounded-xl px-3.5 py-2.5 text-sm ${className}`}
      {...rest}
    />
  );
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> & {
  uiSize?: ControlSize;
  // Kelas pembungkus (lebar), mis. "w-full sm:w-56".
  wrapperClassName?: string;
};

export function Select({
  uiSize = "md",
  className = "",
  wrapperClassName = "",
  children,
  ...rest
}: SelectProps) {
  const padRight = uiSize === "lg" ? "pr-11" : uiSize === "sm" ? "pr-7" : "pr-9";
  const iconRight = uiSize === "lg" ? "right-4" : uiSize === "sm" ? "right-2" : "right-3";
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        className={`${CONTROL} ${SIZE[uiSize]} ${padRight} w-full cursor-pointer appearance-none font-medium ${className}`}
        {...rest}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-muted ${iconRight}`}
      />
    </div>
  );
}

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** Label + kontrol + petunjuk. Kontrol ada di dalam <label>, jadi tidak perlu htmlFor. */
export function Field({ label, hint, className = "", children }: FieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-muted">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-relaxed text-ink-muted">{hint}</span>}
    </label>
  );
}
