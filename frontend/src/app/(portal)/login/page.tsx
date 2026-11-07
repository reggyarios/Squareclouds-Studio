"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { Alert } from "@/components/portal/Alert";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { Button } from "@/components/portal/Button";
import { Field, Input } from "@/components/portal/Field";
import { apiUrl } from "@/lib/api";

export default function LoginPage() {
  // Email atau username; backend membedakannya dari ada/tidaknya "@".
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const formData = new URLSearchParams();
      formData.append("username", identifier);
      formData.append("password", password);

      const res = await fetch(apiUrl("/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const data = await res.json();

      // 403 = akun Pending / Inactive. Tampilkan pesan server apa adanya.
      if (res.status === 403) {
        throw new Error(data.detail || "Akun belum aktif.");
      }

      if (!res.ok) {
        throw new Error(data.detail || "Gagal login. Periksa email/username dan password.");
      }

      localStorage.setItem("token", data.access_token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("name", data.name);

      const hostname = window.location.hostname.toLowerCase();

      if (hostname === "access.squarecloudsmc.com") {
        router.push("/admin-cms");
      } else if (data.role === "Admin") {
        router.push("/admin");
      } else {
        router.push("/creator");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal login. Periksa email/username dan password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Masuk">
      <form className="space-y-5" onSubmit={handleLogin}>
        <Field label="Email atau username">
          <Input
            uiSize="lg"
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="email@studio.com atau username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
        </Field>
        <Field label="Password">
          <Input
            uiSize="lg"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        {error && <Alert tone="error">{error}</Alert>}

        <Button type="submit" size="lg" block icon={LogIn} loading={loading} disabled={loading}>
          {loading ? "Memproses..." : "Masuk"}
        </Button>
      </form>
    </AuthLayout>
  );
}
