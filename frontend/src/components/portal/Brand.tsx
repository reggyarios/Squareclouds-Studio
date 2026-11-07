// Logo Squareclouds (ikon + /logo_font.png), sama dengan navbar landing.
import Image from "next/image";

type BrandProps = {
  // Teks kecil di bawah logo, mis. "Creator Portal".
  caption?: string;
  size?: "md" | "lg";
};

export function Brand({ caption, size = "md" }: BrandProps) {
  const large = size === "lg";
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Image
        src="/logo.png"
        alt=""
        width={355}
        height={355}
        unoptimized
        className={large ? "h-12 w-12 rounded-xl" : "h-9 w-9 rounded-lg"}
      />
      <div className="min-w-0">
        <Image
          src="/logo_font.png"
          alt="Squareclouds"
          width={1425}
          height={548}
          unoptimized
          className={large ? "h-10 w-auto" : "h-7 w-auto"}
        />
        {caption && (
          <p className="mt-1 truncate text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            {caption}
          </p>
        )}
      </div>
    </div>
  );
}
