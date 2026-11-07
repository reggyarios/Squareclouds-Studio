"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LogIn, UserPlus } from "lucide-react";
import { Alert, type AlertTone } from "@/components/portal/Alert";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { Button, buttonClass } from "@/components/portal/Button";
import { Field, Input, Select } from "@/components/portal/Field";
import { LoadingRegion, Skeleton } from "@/components/portal/Skeleton";
import { apiErrorMessage, apiUrl } from "@/lib/api";
import { JOB_OPTIONS, USERNAME_HINT, USERNAME_PATTERN } from "@/lib/portal";

const MIN_PASSWORD_LENGTH = 8;

type Invite =
  { state: "checking" } | { state: "invalid"; message: string } | { state: "valid"; email: string };

function Notice({ tone, children }: { tone: AlertTone; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <Alert tone={tone}>{children}</Alert>
      <Link
        href="/login"
        className={buttonClass({ variant: "secondary", size: "lg", block: true })}
      >
        <LogIn size={18} aria-hidden="true" />
        Ke halaman masuk
      </Link>
    </div>
  );
}

/** Skeleton form pendaftaran (saat memeriksa undangan). */
function FormSkeleton({ label }: { label: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="space-y-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-2 h-12 rounded-full" />
          </div>
        ))}
        <Skeleton className="h-12 rounded-full" />
      </div>
    </LoadingRegion>
  );
}

function RegisterForm() {
  const token = useSearchParams().get("token");
  const [invite, setInvite] = useState<Invite>({ state: "checking" });
  const [form, setForm] = useState({
    username: "",
    name: "",
    password: "",
    confirmPassword: "",
    job_title: JOB_OPTIONS[0],
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetch(apiUrl(`/register/${encodeURIComponent(token)}`))
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (res.ok && data?.email) {
          setInvite({ state: "valid", email: data.email });
        } else {
          setInvite({ state: "invalid", message: apiErrorMessage(data, "Undangan tidak valid.") });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInvite({ state: "invalid", message: "Gagal memeriksa undangan. Coba lagi nanti." });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const update =
    (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [field]: e.target.value });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!new RegExp(`^${USERNAME_PATTERN}$`).test(form.username)) {
      setError(`Username ${USERNAME_HINT}`);
      return;
    }
    if (form.password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password minimal ${MIN_PASSWORD_LENGTH} karakter.`);
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl("/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          username: form.username,
          name: form.name,
          password: form.password,
          job_title: form.job_title,
        }),
      });
      const data = await res.json().catch(() => null);

      // 404/410: undangan tidak berlaku lagi (mis. sudah dipakai di tab lain).
      if (res.status === 404 || res.status === 410) {
        setInvite({ state: "invalid", message: apiErrorMessage(data, "Undangan tidak valid.") });
        return;
      }
      if (!res.ok) {
        throw new Error(apiErrorMessage(data, "Pendaftaran gagal. Coba lagi."));
      }

      setSuccess(data?.message || "Pendaftaran diterima. Tunggu persetujuan admin.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pendaftaran gagal. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Notice tone="info">
        Pendaftaran hanya lewat undangan. Hubungi admin Squareclouds Studio.
      </Notice>
    );
  }
  if (success) return <Notice tone="success">{success}</Notice>;
  if (invite.state === "invalid") return <Notice tone="error">{invite.message}</Notice>;
  if (invite.state === "checking") return <FormSkeleton label="Memeriksa undangan" />;

  return (
    <>
      <form className="space-y-5" onSubmit={handleRegister}>
        <Field label="Email">
          <Input uiSize="lg" type="email" readOnly value={invite.email} />
        </Field>
        <Field label="Username" hint={`${USERNAME_HINT} Bisa dipakai untuk masuk selain email.`}>
          {/* Disimpan lowercase, jadi langsung ditampilkan lowercase. */}
          <Input
            uiSize="lg"
            type="text"
            required
            pattern={USERNAME_PATTERN}
            title={USERNAME_HINT}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="nama_kamu"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })}
          />
        </Field>
        <Field label="Nama">
          <Input
            uiSize="lg"
            type="text"
            required
            placeholder="Nama lengkap"
            value={form.name}
            onChange={update("name")}
          />
        </Field>
        <Field label="Password">
          <Input
            uiSize="lg"
            type="password"
            required
            minLength={MIN_PASSWORD_LENGTH}
            placeholder="Minimal 8 karakter"
            value={form.password}
            onChange={update("password")}
          />
        </Field>
        <Field label="Konfirmasi password">
          <Input
            uiSize="lg"
            type="password"
            required
            placeholder="••••••••"
            value={form.confirmPassword}
            onChange={update("confirmPassword")}
          />
        </Field>
        <Field label="Jabatan">
          <Select uiSize="lg" required value={form.job_title} onChange={update("job_title")}>
            {JOB_OPTIONS.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </Select>
        </Field>

        {error && <Alert tone="error">{error}</Alert>}

        <Button type="submit" size="lg" block icon={UserPlus} loading={loading} disabled={loading}>
          {loading ? "Memproses..." : "Buat akun"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-bold text-brand-600 hover:text-brand-700">
          Masuk
        </Link>
      </p>
    </>
  );
}

export default function RegisterPage() {
  return (
    <AuthLayout title="Daftar sebagai kreator">
      {/* useSearchParams butuh Suspense supaya halaman tetap bisa di-prerender. */}
      <Suspense fallback={<FormSkeleton label="Memuat" />}>
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
