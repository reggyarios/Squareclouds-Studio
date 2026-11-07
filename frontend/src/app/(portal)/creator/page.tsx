"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { ChartColumn, CircleAlert, PackageCheck, Pencil, Plus, Save, Wallet } from "lucide-react";
import { Alert } from "@/components/portal/Alert";
import { ContentStatusBadge } from "@/components/portal/Badge";
import { Button } from "@/components/portal/Button";
import { Card, CardBody, CardHeader } from "@/components/portal/Card";
import { EmptyState } from "@/components/portal/EmptyState";
import { Field, Input, Select } from "@/components/portal/Field";
import { PageHeader } from "@/components/portal/PageHeader";
import { PortalTopbar } from "@/components/portal/PortalShell";
import {
  LoadingRegion,
  Skeleton,
  SkeletonStats,
  SkeletonTable,
} from "@/components/portal/Skeleton";
import { TBody, TD, TH, THead, TR, Table } from "@/components/portal/Table";
import { apiFetch } from "@/lib/auth";
import {
  EWALLET_PROVIDERS,
  MASKED_PAYOUT_FIELDS,
  PAYOUT_FIELDS,
  PAYOUT_FIELD_LABEL,
  PAYOUT_METHOD_LABEL,
  type PayoutMethod,
  formatIDR,
  formatMonth,
  formatUsd,
} from "@/lib/portal";

type Payout = {
  id: number;
  // YYYY-MM; null = payout lama sebelum payout per bulan.
  period_month: string | null;
  paid_at: string;
  amount_usd: number;
  idr_rate: number | null;
  amount_idr: number | null;
  method: PayoutMethod;
  note: string | null;
};

// Respons /creator-dashboard/: hanya unit dan bagian kreator. Semua angka
// uang sudah dihitung backend (earnings.py).
type Dashboard = {
  nama: string;
  job_title: string | null;
  proyek: {
    name: string;
    status: string | null;
    pack_type: string | null;
    release_date: string | null;
  }[];
  grafik_harian: { date: string; content_name: string; quantity: number }[];
  total_earned_usd: number;
  total_paid_usd: number;
  outstanding_usd: number;
  idr_rate: number;
  // null kalau metode payout PayPal atau belum diisi.
  total_earned_idr: number | null;
  total_paid_idr: number | null;
  outstanding_idr: number | null;
  by_content: {
    content_id: number;
    name: string;
    status: string | null;
    units: number;
    share_usd: number;
  }[];
  by_month: { month: string; units: number; share_usd: number }[];
  payouts: Payout[];
};

type PayoutPreference = {
  payout_method: PayoutMethod | null;
  payout_details_masked: Record<string, string> | null;
};

type PayoutForm = { method: PayoutMethod; details: Record<string, string> };

const errMsg = (err: unknown) => (err instanceof Error ? err.message : "Terjadi kesalahan.");

const formatDate = (value: string) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

// Warna seri grafik dari token --chart-1..6 (globals.css), urutan tetap per konten.
const CHART_SERIES = 6;
const chartColor = (idx: number) => `var(--chart-${(idx % CHART_SERIES) + 1})`;

export default function CreatorDashboard() {
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [payoutPref, setPayoutPref] = useState<PayoutPreference | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  // Payout terbaru kalau tanggal bayarnya dalam 30 hari terakhir (untuk banner).
  const [recentPayout, setRecentPayout] = useState<Payout | null>(null);

  // null = tidak sedang mengubah metode payout.
  const [payoutForm, setPayoutForm] = useState<PayoutForm | null>(null);
  const [savingPayout, setSavingPayout] = useState(false);
  const [payoutError, setPayoutError] = useState("");
  const [payoutMessage, setPayoutMessage] = useState("");

  const handleLogout = useCallback(() => {
    localStorage.clear();
    router.push("/login");
  }, [router]);

  const api = useCallback(
    (path: string, init?: RequestInit) => apiFetch(path, init, handleLogout),
    [handleLogout]
  );

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      router.push("/login");
      return;
    }
    Promise.all([api("/creator-dashboard/"), api("/me/payout")])
      .then(([dashboard, pref]: [Dashboard, PayoutPreference]) => {
        setData(dashboard);
        setPayoutPref(pref);
        // by_month urut dari bulan terbaru.
        if (dashboard.by_month.length > 0) setSelectedMonth(dashboard.by_month[0].month);
        // payouts urut dari tanggal bayar terbaru; batasnya 30 hari sebelum
        // awal hari ini (zona waktu browser).
        const latest = dashboard.payouts[0];
        const cutoff = new Date();
        cutoff.setHours(0, 0, 0, 0);
        cutoff.setDate(cutoff.getDate() - 30);
        if (latest && new Date(`${latest.paid_at}T00:00:00`) >= cutoff) setRecentPayout(latest);
      })
      .catch((err) => setLoadError(errMsg(err)))
      .finally(() => setLoading(false));
  }, [router, api]);

  // ==========================================================================
  // METODE PAYOUT
  // ==========================================================================

  const startEditPayout = () => {
    const method = payoutPref?.payout_method ?? "paypal";
    const saved = payoutPref?.payout_details_masked ?? {};
    // Field termask harus diisi ulang; sisanya diisi dari data tersimpan.
    const details = Object.fromEntries(
      PAYOUT_FIELDS[method].map((f) => [f, MASKED_PAYOUT_FIELDS.includes(f) ? "" : saved[f] || ""])
    );
    setPayoutError("");
    setPayoutMessage("");
    setPayoutForm({ method, details });
  };

  const updatePayoutForm = (patch: Partial<PayoutForm>) =>
    setPayoutForm((form) => form && { ...form, ...patch });

  const handleSavePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutForm) return;
    setSavingPayout(true);
    setPayoutError("");
    try {
      const details = Object.fromEntries(
        PAYOUT_FIELDS[payoutForm.method].map((f) => [f, (payoutForm.details[f] || "").trim()])
      );
      const res = await api("/me/payout", {
        method: "PUT",
        body: JSON.stringify({ payout_method: payoutForm.method, payout_details: details }),
      });
      setPayoutPref({
        payout_method: res.payout_method,
        payout_details_masked: res.payout_details_masked,
      });
      setPayoutForm(null);
      setPayoutMessage(res.message);
      // Perkiraan rupiah di kartu ringkasan tergantung metode payout.
      setData(await api("/creator-dashboard/"));
    } catch (err) {
      setPayoutError(errMsg(err));
    } finally {
      setSavingPayout(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-surface-muted">
        <PortalTopbar caption="Creator Portal" accountName="" onLogout={handleLogout} />
        <LoadingRegion label="Memuat dashboard">
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 md:py-10">
            <Skeleton className="h-9 w-64 max-w-full" />
            <SkeletonStats />
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <SkeletonTable rows={3} />
              <SkeletonTable rows={3} />
            </div>
            <Skeleton className="h-[420px] w-full rounded-2xl" />
          </div>
        </LoadingRegion>
      </div>
    );

  if (!data)
    return (
      <div className="min-h-screen bg-surface-muted">
        <PortalTopbar caption="Creator Portal" accountName="" onLogout={handleLogout} />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Card>
            <EmptyState
              icon={CircleAlert}
              title={loadError || "Gagal memuat dashboard."}
              description="Muat ulang halaman, atau keluar lalu masuk lagi."
            />
          </Card>
        </main>
      </div>
    );

  const availableMonths = data.by_month.map((m) => m.month);

  // LOGIKA STATUS PROYEK: Sembunyikan jika Published DAN sudah ada penjualannya
  const activeProjects = data.proyek.filter((p) => {
    if (p.status !== "Published") return true;
    return !data.by_content.some((c) => c.name === p.name && c.units > 0);
  });

  const summaryCards = [
    {
      label: "Total diperoleh",
      usd: data.total_earned_usd,
      idr: data.total_earned_idr,
      hint: "Seluruh bagian Anda dari penjualan konten.",
    },
    {
      label: "Sudah dibayar",
      usd: data.total_paid_usd,
      idr: data.total_paid_idr,
      hint: "Total payout yang sudah dikirim ke Anda.",
    },
    {
      label: "Saldo tertunda",
      usd: data.outstanding_usd,
      idr: data.outstanding_idr,
      hint: "Akan dibayarkan pada payout berikutnya.",
    },
  ];

  // ============================================================================
  // LOGIKA GRAFIK GARIS (ANTI-PUTUS & PAKSA TITIK 0)
  // ============================================================================
  const dailyDataObj: Record<string, Record<string, number | string>> = {};
  const contentNamesSet = new Set<string>();

  data.grafik_harian.forEach((item) => {
    if (!item.date.startsWith(selectedMonth)) return;
    contentNamesSet.add(item.content_name);
  });
  const contentNamesArray = Array.from(contentNamesSet);

  if (selectedMonth) {
    const [yearStr, monthStr] = selectedMonth.split("-");
    if (yearStr && monthStr) {
      const daysInMonth = new Date(parseInt(yearStr), parseInt(monthStr), 0).getDate();

      for (let i = 1; i <= daysInMonth; i++) {
        const fullDateStr = `${selectedMonth}-${i.toString().padStart(2, "0")}`;
        dailyDataObj[fullDateStr] = { date: fullDateStr };
        contentNamesArray.forEach((cName) => {
          dailyDataObj[fullDateStr][cName] = 0;
        });
      }
    }
  }

  data.grafik_harian.forEach((item) => {
    if (!item.date.startsWith(selectedMonth)) return;
    if (!dailyDataObj[item.date]) {
      dailyDataObj[item.date] = { date: item.date };
      contentNamesArray.forEach((cName) => {
        dailyDataObj[item.date][cName] = 0;
      });
    }
    dailyDataObj[item.date][item.content_name] = item.quantity;
  });

  const lineChartData = Object.values(dailyDataObj).sort((a, b) =>
    String(a.date).localeCompare(String(b.date))
  );

  const savedMethod = payoutPref?.payout_method ?? null;
  const savedDetails = payoutPref?.payout_details_masked ?? {};

  return (
    <div className="min-h-screen bg-surface-muted">
      <PortalTopbar
        caption="Creator Portal"
        accountName={data.nama}
        accountRole={data.job_title}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 md:py-10">
        <PageHeader
          title={`Halo, ${data.nama}`}
          description="Ringkasan pendapatan, payout, dan penjualan konten Anda."
        />

        {recentPayout && (
          <Alert tone="success">
            Payout terakhir:{" "}
            <span className="tabular-nums">{formatUsd(recentPayout.amount_usd)}</span> pada{" "}
            {formatDate(recentPayout.paid_at)}
          </Alert>
        )}

        {/* KARTU RINGKASAN */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {summaryCards.map((card, idx) => {
            // Saldo tertunda disorot (gradien brand).
            const highlight = idx === summaryCards.length - 1;
            return (
              <Card key={card.label} brand={highlight} className="p-6">
                <h2
                  className={`text-xs font-bold uppercase tracking-wide ${highlight ? "text-white/75" : "text-ink-muted"}`}
                >
                  {card.label}
                </h2>
                <p className="mt-3 font-heading text-4xl font-black tabular-nums">
                  {formatUsd(card.usd)}
                </p>
                {card.idr !== null && (
                  <p
                    className={`mt-1 text-sm font-semibold tabular-nums ${highlight ? "text-white/85" : "text-ink-muted"}`}
                  >
                    ≈ {formatIDR(card.idr)}
                  </p>
                )}
                <p className={`mt-4 text-xs ${highlight ? "text-white/75" : "text-ink-muted"}`}>
                  {card.hint}
                </p>
              </Card>
            );
          })}
        </div>

        {/* METODE PAYOUT & STATUS PROYEK */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="flex flex-col">
            <CardHeader
              title="Metode payout"
              actions={
                !payoutForm && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={savedMethod ? Pencil : Plus}
                    onClick={startEditPayout}
                  >
                    {savedMethod ? "Ubah" : "Atur"}
                  </Button>
                )
              }
            />
            <CardBody className="flex flex-1 flex-col gap-4">
              {payoutMessage && !payoutForm && <Alert tone="success">{payoutMessage}</Alert>}

              {payoutForm ? (
                <form onSubmit={handleSavePayout} className="space-y-4">
                  <Field label="Metode">
                    <Select
                      value={payoutForm.method}
                      onChange={(e) => updatePayoutForm({ method: e.target.value as PayoutMethod })}
                    >
                      {(Object.keys(PAYOUT_METHOD_LABEL) as PayoutMethod[]).map((m) => (
                        <option key={m} value={m}>
                          {PAYOUT_METHOD_LABEL[m]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  {PAYOUT_FIELDS[payoutForm.method].map((field) => {
                    const value = payoutForm.details[field] || "";
                    const onChange = (v: string) =>
                      updatePayoutForm({ details: { ...payoutForm.details, [field]: v } });
                    return (
                      <Field key={field} label={PAYOUT_FIELD_LABEL[field]}>
                        {field === "provider" ? (
                          <Select required value={value} onChange={(e) => onChange(e.target.value)}>
                            <option value="" disabled>
                              Pilih e-wallet
                            </option>
                            {EWALLET_PROVIDERS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <Input
                            required
                            type={
                              field === "paypal_email"
                                ? "email"
                                : field === "phone"
                                  ? "tel"
                                  : "text"
                            }
                            inputMode={field === "account_number" ? "numeric" : undefined}
                            value={value}
                            onChange={(e) => onChange(e.target.value)}
                            placeholder={
                              field === "phone"
                                ? "08xxxxxxxxxx"
                                : field === "account_number"
                                  ? "6–20 digit"
                                  : undefined
                            }
                          />
                        )}
                      </Field>
                    );
                  })}

                  {payoutError && <Alert tone="error">{payoutError}</Alert>}

                  <div className="flex gap-3 pt-1">
                    <Button
                      type="submit"
                      icon={Save}
                      loading={savingPayout}
                      disabled={savingPayout}
                      className="flex-1"
                    >
                      {savingPayout ? "Menyimpan..." : "Simpan"}
                    </Button>
                    <Button variant="secondary" onClick={() => setPayoutForm(null)}>
                      Batal
                    </Button>
                  </div>
                </form>
              ) : savedMethod ? (
                <div className="space-y-2">
                  <p className="font-bold text-ink">{PAYOUT_METHOD_LABEL[savedMethod]}</p>
                  {PAYOUT_FIELDS[savedMethod].map((field) => (
                    <div key={field} className="flex justify-between gap-4 text-sm">
                      <span className="text-ink-muted">{PAYOUT_FIELD_LABEL[field]}</span>
                      <span className="break-all text-right font-bold tabular-nums text-ink">
                        {savedDetails[field] || "-"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert tone="warning">
                  Anda belum mengisi metode payout. Isi dulu supaya pendapatan bisa dibayarkan.
                </Alert>
              )}

              <p className="mt-auto text-xs leading-relaxed text-ink-muted">
                Payout bank/e-wallet dikonversi dengan kurs {formatIDR(data.idr_rate)}/$ yang
                ditetapkan Squareclouds Studio.
              </p>
            </CardBody>
          </Card>

          <Card className="flex flex-col">
            <CardHeader title="Status proyek" />
            <CardBody className="flex flex-1 flex-col">
              {activeProjects.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-2xl bg-surface-muted">
                  <EmptyState
                    compact
                    icon={PackageCheck}
                    title="Semua proyek Anda sudah rilis dan mencetak penjualan."
                  />
                </div>
              ) : (
                <ul className="max-h-[260px] flex-1 space-y-2 overflow-y-auto pr-1">
                  {activeProjects.map((p) => (
                    <li
                      key={p.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">{p.name}</p>
                        {(p.pack_type || p.release_date) && (
                          <p className="text-xs text-ink-muted">
                            {[p.pack_type, p.release_date && `Rilis ${p.release_date}`]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </div>
                      <ContentStatusBadge status={p.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        {/* GRAFIK GARIS (UNIT) */}
        <Card>
          <CardHeader
            title="Penjualan unit harian"
            actions={
              availableMonths.length > 0 && (
                <Select
                  aria-label="Pilih bulan"
                  wrapperClassName="w-48"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {formatMonth(m)}
                    </option>
                  ))}
                </Select>
              )
            }
          />
          <CardBody>
            <div className="h-[350px] w-full">
              {lineChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={lineChartData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="date"
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={{ stroke: "var(--border)" }}
                      tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                      dy={10}
                    />
                    <YAxis
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={{ stroke: "var(--border)" }}
                      tick={{ fill: "var(--ink-muted)", fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        boxShadow: "var(--elevation-soft)",
                        fontSize: "12px",
                      }}
                      labelStyle={{ color: "var(--ink)", fontWeight: 700 }}
                    />
                    <Legend
                      iconType="circle"
                      wrapperStyle={{ fontSize: "12px", fontWeight: 600, paddingTop: "10px" }}
                      formatter={(value) => <span style={{ color: "var(--ink)" }}>{value}</span>}
                    />
                    {contentNamesArray.map((cName, idx) => (
                      <Line
                        key={cName}
                        type="linear"
                        dataKey={cName}
                        stroke={chartColor(idx)}
                        strokeWidth={2}
                        activeDot={{ r: 6 }}
                        dot={{ r: 4 }}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-2xl bg-surface-muted">
                  <EmptyState
                    compact
                    icon={ChartColumn}
                    title="Tidak ada data harian untuk periode ini."
                  />
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* TABEL PER KONTEN */}
        <Card>
          <CardHeader
            title="Per konten"
            description="Total sejak rilis untuk setiap konten yang tertaut ke Anda."
          />
          {data.by_content.length === 0 ? (
            <EmptyState title="Belum ada konten yang tertaut ke akun Anda." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Konten</TH>
                  <TH>Status</TH>
                  <TH numeric>Unit terjual</TH>
                  <TH numeric>Pendapatan saya</TH>
                </tr>
              </THead>
              <TBody>
                {data.by_content.map((c) => (
                  <TR key={c.content_id}>
                    <TD className="font-bold">{c.name}</TD>
                    <TD>
                      <ContentStatusBadge status={c.status} />
                    </TD>
                    <TD numeric className="font-semibold text-ink-muted">
                      {c.units.toLocaleString("id-ID")}
                    </TD>
                    <TD numeric className="font-black text-success">
                      {formatUsd(c.share_usd)}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        {/* TABEL PER BULAN */}
        <Card>
          <CardHeader title="Per bulan" />
          {data.by_month.length === 0 ? (
            <EmptyState title="Belum ada catatan penjualan." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Bulan</TH>
                  <TH numeric>Unit terjual</TH>
                  <TH numeric>Pendapatan saya</TH>
                </tr>
              </THead>
              <TBody>
                {data.by_month.map((m) => (
                  <TR key={m.month}>
                    <TD className="font-bold">{formatMonth(m.month)}</TD>
                    <TD numeric className="font-semibold text-ink-muted">
                      {m.units.toLocaleString("id-ID")}
                    </TD>
                    <TD numeric className="font-black text-success">
                      {formatUsd(m.share_usd)}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>

        {/* RIWAYAT PAYOUT */}
        <Card>
          <CardHeader title="Riwayat payout" />
          {data.payouts.length === 0 ? (
            <EmptyState icon={Wallet} title="Belum ada payout." />
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Periode</TH>
                  <TH>Tanggal</TH>
                  <TH numeric>Jumlah</TH>
                  <TH numeric>Rupiah</TH>
                  <TH>Metode</TH>
                  <TH>Catatan</TH>
                </tr>
              </THead>
              <TBody>
                {data.payouts.map((p) => (
                  <TR key={p.id}>
                    <TD className="whitespace-nowrap font-bold">
                      {p.period_month ? formatMonth(p.period_month) : "-"}
                    </TD>
                    <TD className="whitespace-nowrap text-ink-muted">{formatDate(p.paid_at)}</TD>
                    <TD numeric className="font-black">
                      {formatUsd(p.amount_usd)}
                    </TD>
                    <TD numeric>
                      {p.amount_idr !== null ? (
                        <>
                          <span className="font-bold">{formatIDR(p.amount_idr)}</span>
                          {p.idr_rate !== null && (
                            <span className="block text-xs text-ink-muted">
                              kurs {formatIDR(p.idr_rate)}/$
                            </span>
                          )}
                        </>
                      ) : (
                        "-"
                      )}
                    </TD>
                    <TD className="text-ink-muted">{PAYOUT_METHOD_LABEL[p.method] || p.method}</TD>
                    <TD className="text-ink-muted">{p.note || "-"}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </main>
    </div>
  );
}
