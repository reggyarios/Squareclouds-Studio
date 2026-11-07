// Tombol portal. primary = .btn-primary landing (pill, bayangan biru),
// secondary = outline brand, danger = outline merah, ghost = tanpa bingkai.
// buttonClass() dipakai juga untuk <a>/<Link> yang tampil sebagai tombol.
import { LoaderCircle, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold whitespace-nowrap " +
  "transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const VARIANT: Record<ButtonVariant, string> = {
  // Warna, bayangan, dan efek hover (naik sedikit) dari .btn-primary di globals.css.
  primary: "btn-primary",
  secondary:
    "border border-brand-600 bg-surface text-brand-600 not-disabled:hover:-translate-y-0.5 not-disabled:hover:bg-brand-600/5",
  danger:
    "border border-danger/50 bg-surface text-danger not-disabled:hover:-translate-y-0.5 not-disabled:hover:border-danger not-disabled:hover:bg-danger/5",
  ghost: "text-ink-muted not-disabled:hover:bg-ink/5 not-disabled:hover:text-ink",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3.5 text-xs",
  md: "h-10 gap-2 px-5 text-sm",
  lg: "h-12 gap-2 px-6 text-base",
};

export const ICON_SIZE: Record<ButtonSize, number> = { sm: 16, md: 16, lg: 18 };

type StyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // Lebar penuh.
  block?: boolean;
  className?: string;
};

export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
  className = "",
}: StyleOptions = {}) {
  return `${BASE} ${VARIANT[variant]} ${SIZE[size]} ${block ? "w-full" : ""} ${className}`.trim();
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  StyleOptions & {
    icon?: LucideIcon;
    // Ganti ikon dengan spinner; status disabled tetap diatur pemanggil.
    loading?: boolean;
  };

export function Button({
  variant,
  size = "md",
  block,
  className,
  icon: Icon,
  loading = false,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const iconSize = ICON_SIZE[size];
  return (
    <button type={type} className={buttonClass({ variant, size, block, className })} {...rest}>
      {loading ? (
        <LoaderCircle size={iconSize} className="animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon size={iconSize} aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
