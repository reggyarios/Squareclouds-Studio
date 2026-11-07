"use client";

// Kerangka halaman portal.
// - PortalShell: sidebar (admin & CMS). Desktop: menempel di kiri; mobile
//   (< md): bar atas + tombol menu yang membuka sidebar sebagai drawer.
// - PortalTopbar: bar atas sederhana (dashboard kreator, tanpa menu).
import { LogOut, Menu, X, type LucideIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Brand } from "./Brand";
import { Button } from "./Button";

export type NavItem<K extends string> = {
  key: K;
  label: string;
  icon: LucideIcon;
  // Angka kecil di kanan (mis. jumlah yang menunggu tindakan); 0 = disembunyikan.
  badge?: number;
};

type AccountProps = {
  accountName: string;
  // Keterangan di bawah nama, mis. "Admin" atau job title.
  accountRole?: string | null;
  onLogout: () => void;
};

type PortalShellProps<K extends string> = AccountProps & {
  caption: string;
  items: NavItem<K>[];
  active: K;
  onSelect: (key: K) => void;
  // Tombol tambahan di atas Keluar (mis. pindah ke Portal Admin).
  footerActions?: ReactNode;
  children: ReactNode;
};

export function PortalShell<K extends string>({
  caption,
  items,
  active,
  onSelect,
  accountName,
  accountRole,
  onLogout,
  footerActions,
  children,
}: PortalShellProps<K>) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Drawer terbuka: scroll halaman dikunci, Escape menutup, dan drawer ikut
  // tertutup kalau layar dilebarkan ke ukuran desktop.
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const menuButton = menuButtonRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = () => desktop.matches && setDrawerOpen(false);
    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onResize);
      menuButton?.focus();
    };
  }, [drawerOpen]);

  const select = (key: K) => {
    onSelect(key);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-surface-muted md:flex">
      {/* Latar gelap drawer (mobile) */}
      <div
        aria-hidden="true"
        onClick={() => setDrawerOpen(false)}
        className={`fixed inset-0 z-30 bg-ink/50 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          drawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="portal-sidebar"
        aria-label="Navigasi portal"
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(85vw,18rem)] flex-col border-r border-border bg-surface duration-300 md:visible md:sticky md:top-0 md:z-auto md:h-screen md:w-68 md:shrink-0 md:on-canvas md:shadow-none md:transition-none ${
          drawerOpen
            ? // Langsung terlihat saat dibuka (supaya fokus bisa pindah ke dalam drawer);
              // saat ditutup, visibility ikut transisi agar slide keluar tetap terlihat.
              "visible on-canvas shadow-2xl transition-[translate]"
            : "invisible off-canvas transition-[translate,visibility]"
        }`}
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-6 pt-7">
          <Brand caption={caption} />
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-ink/5 hover:text-ink md:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu" className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-3">
          {items.map((item) => {
            const isActive = item.key === active;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => select(item.key)}
                className={`flex items-center gap-2.5 rounded-full px-3.5 py-2.5 text-left text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-brand-600 text-white shadow-brand"
                    : "text-ink-muted hover:nudge hover:bg-brand-600/5 hover:text-brand-700"
                }`}
              >
                <Icon size={18} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {!!item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                      isActive ? "bg-surface/20 text-white" : "bg-warning text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <AccountCard accountName={accountName} accountRole={accountRole} />
          <div className="mt-3 space-y-2">
            {footerActions}
            <Button variant="secondary" block icon={LogOut} onClick={onLogout}>
              Keluar
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Bar atas mobile */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 backdrop-blur-md md:hidden">
          <Brand caption={caption} />
          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Buka menu"
            aria-expanded={drawerOpen}
            aria-controls="portal-sidebar"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-ink transition hover:border-brand-600 hover:text-brand-600"
          >
            <Menu size={18} aria-hidden="true" />
          </button>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-10 xl:px-10">{children}</main>
      </div>
    </div>
  );
}

function AccountCard({ accountName, accountRole }: Omit<AccountProps, "onLogout">) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600/10 font-heading text-sm font-black text-brand-700"
      >
        {accountName.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-ink">{accountName}</p>
        {accountRole && <p className="truncate text-xs text-ink-muted">{accountRole}</p>}
      </div>
    </div>
  );
}

type PortalTopbarProps = AccountProps & { caption: string };

/** Bar atas tanpa menu (dashboard kreator). */
export function PortalTopbar({ caption, accountName, accountRole, onLogout }: PortalTopbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:h-20">
        <Brand caption={caption} />
        <div className="flex min-w-0 items-center gap-4">
          <div className="hidden min-w-0 text-right sm:block">
            <p className="truncate text-sm font-bold text-ink">{accountName}</p>
            {accountRole && (
              <p className="truncate text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {accountRole}
              </p>
            )}
          </div>
          <Button variant="secondary" size="sm" icon={LogOut} onClick={onLogout}>
            Keluar
          </Button>
        </div>
      </div>
    </header>
  );
}
