// Halaman masuk / daftar: latar biru seperti hero landing (awan bergerak
// pelan), kartu kaca di tengah, logo di atas form.
import type { ReactNode } from "react";
import { Brand } from "./Brand";
import { Card } from "./Card";

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-linear-to-b from-brand-600 via-brand-600 to-brand-500 px-4 py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] animate-pan-cloud bg-[url('/Transparent%20sky.png')] bg-[length:auto_100%] bg-bottom bg-repeat-x opacity-90 [mask-image:linear-gradient(to_bottom,transparent,black_45%)] motion-reduce:animate-none"
      />
      <div className="relative z-10 w-full max-w-md animate-hero-card-in motion-reduce:animate-none">
        <Card glass className="px-6 py-8 sm:px-10 sm:py-10">
          <div className="flex justify-center">
            <Brand size="lg" />
          </div>
          <h1 className="mt-8 text-center font-heading text-3xl font-black tracking-tight text-ink">
            {title}
          </h1>
          <div className="mt-8">{children}</div>
        </Card>
      </div>
    </div>
  );
}
