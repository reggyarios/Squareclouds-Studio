"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  ChartColumn,
  Check,
  ExternalLink,
  MailCheck,
  MailX,
  Package,
  RefreshCw,
  Save,
  Send,
  Settings,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { Alert, alertTone } from "@/components/portal/Alert";
import { AccountStatusBadge, Badge, ContentStatusBadge } from "@/components/portal/Badge";
import { Button } from "@/components/portal/Button";
import { Card, CardHeader } from "@/components/portal/Card";
import { EmptyState } from "@/components/portal/EmptyState";
import { Field, Input, Select, Textarea } from "@/components/portal/Field";
import { Modal, useConfirmDialog } from "@/components/portal/Modal";
import { PageHeader } from "@/components/portal/PageHeader";
import { PayoutItemsTable } from "@/components/portal/PayoutItems";
import { type NavItem, PortalShell } from "@/components/portal/PortalShell";
import { LoadingRegion, Skeleton, SkeletonTable } from "@/components/portal/Skeleton";
import { TBody, TD, TFoot, TH, THead, TR, Table, TableEmpty } from "@/components/portal/Table";
import { apiFetch } from "@/lib/auth";
import {
  JOB_OPTIONS,
  PAYOUT_FIELDS,
  PAYOUT_FIELD_LABEL,
  PAYOUT_METHOD_LABEL,
  type PayoutItem,
  type PayoutMethod,
  formatIDR,
  formatMonth,
  formatUsd,
} from "@/lib/portal";

type Tab = "undangan" | "kreator" | "konten" | "laporan" | "pengaturan";

type Invitation = {
  id: number;
  email: string;
  created_at: string;
  expires_at: string;
  expired: boolean;
};

type Creator = {
  id: number;
  name: string;
  // null untuk akun lama yang dibuat sebelum ada username.
  username: string | null;
  email: string;
  role: string;
  job_title: string | null;
  account_status: "Pending" | "Active" | "Inactive";
  created_at: string | null;
};

type ContentSplit = { user_id: number; user_name: string; split_percentage: number };

type Content = {
  id: number;
  name: string;
  status: string | null;
  pack_type: string | null;
  world_type: string | null;
  tier: number | null;
  price: number | null;
  release_date: string | null;
  pathway_status: string | null;
  last_synced_at: string | null;
  units_total: number;
  // All-time, dihitung backend/earnings.py.
  gross_usd: number;
  net_usd: number;
  splits: ContentSplit[];
};

type SplitRow = { user_id: number; name: string; checked: boolean; percentage: string };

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
  // Snapshot data payout saat dibayar.
  details: Record<string, string> | null;
  created_at: string;
  // Waktu email notifikasi terkirim; null = gagal / belum terkirim.
  notified_at: string | null;
  // File ID slip di Google Drive; null = belum tersimpan (upload ulang).
  drive_file_id: string | null;
};

// Respons /users/{id}/earnings (creator_summary versi admin).
type CreatorEarnings = {
  total_earned_usd: number;
  total_paid_usd: number;
  outstanding_usd: number;
  idr_rate: number;
  total_earned_idr: number | null;
  total_paid_idr: number | null;
  outstanding_idr: number | null;
  by_content: {
    content_id: number;
    name: string;
    status: string | null;
    units: number;
    gross_usd: number;
    net_usd: number;
    split_pct: number;
    share_usd: number;
  }[];
  payouts: Payout[];
  // Bulan lengkap (earnings.creator_months), urut lama ke baru. Bulan
  // berjalan tidak pernah ada di sini.
  months: EarningMonth[];
  payout_method: PayoutMethod | null;
  payout_details: Record<string, string> | null;
};

type EarningMonth = {
  month: string;
  units: number;
  // Persis jumlah yang dicatat POST /payouts untuk bulan ini.
  share_usd: number;
  // null untuk PayPal / metode belum diisi.
  share_idr: number | null;
  paid: boolean;
  payout_id: number | null;
  // Rincian per konten (preview sebelum dicatat); Σ share_usd = share_usd bulan.
  items: PayoutItem[];
};

type PayoutForm = { period_month: string; note: string; paid_at: string };

// Bulan yang bisa dipilih di form Catat pembayaran (sama dengan syarat
// POST /payouts: belum dibayar dan ada pendapatan).
const payableMonths = (months: EarningMonth[]) => months.filter((m) => !m.paid && m.share_usd > 0);

const periodOptionLabel = (m: EarningMonth) =>
  `${formatMonth(m.month)} — ${formatUsd(m.share_usd)}` +
  (m.share_idr !== null ? ` (≈ ${formatIDR(m.share_idr)})` : "");

type MoneyTotals = {
  units: number;
  gross_usd: number;
  net80_usd: number;
  net_usd: number;
  creators_share_usd: number;
  squareclouds_share_usd: number;
};

type ReportContent = MoneyTotals & {
  content_id: number;
  name: string;
  status: string | null;
  creators: { user_id: number; name: string; split_pct: number; share_usd: number }[];
};

// Respons /admin-reports/ (earnings.admin_overview).
type Report = {
  paypal_fee_pct: number;
  totals: MoneyTotals;
  by_content: ReportContent[];
  by_month: (MoneyTotals & { month: string; by_content: ReportContent[] })[];
};

type SettingsForm = { paypal_fee_pct: string; idr_rate: string; company_address: string };

const MAX_CREATOR_SPLIT = 80;

// Judul bagian di dalam modal Pendapatan & Payout.
const SECTION_TITLE = "mb-2 font-heading text-base font-extrabold text-ink";

const errMsg = (err: unknown) => (err instanceof Error ? err.message : "Terjadi kesalahan.");

const formatDate = (value: string | null) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
};

const formatDateTime = (value: string | null) => {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};

const roundPct = (n: number) => Math.round(n * 1e6) / 1e6;

// YYYY-MM-DD hari ini (zona waktu browser), untuk default tanggal bayar.
const todayIso = () => new Date().toLocaleDateString("en-CA");

const payoutDetailsText = (method: PayoutMethod, details: Record<string, string> | null) =>
  (PAYOUT_FIELDS[method] || [])
    .map((f) => details?.[f])
    .filter(Boolean)
    .join(" · ") || "-";

// Sel Unit, Gross, Net, Bagian Kreator, Squareclouds di tabel laporan.
function MoneyCells({ totals, strong = false }: { totals: MoneyTotals; strong?: boolean }) {
  const weight = strong ? "font-black" : "font-semibold";
  return (
    <>
      <TD numeric className={`${weight} text-ink-muted`}>
        {totals.units.toLocaleString("id-ID")}
      </TD>
      <TD numeric className={weight}>
        {formatUsd(totals.gross_usd)}
      </TD>
      <TD numeric className={weight}>
        {formatUsd(totals.net_usd)}
      </TD>
      <TD numeric className={`${weight} text-success`}>
        {formatUsd(totals.creators_share_usd)}
      </TD>
      <TD numeric className={`${weight} text-brand-600`}>
        {formatUsd(totals.squareclouds_share_usd)}
      </TD>
    </>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [adminName, setAdminName] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("undangan");
  const [loading, setLoading] = useState(true);

  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  // "new" = form kirim undangan, angka = id undangan yang sedang diproses.
  const [busyInvite, setBusyInvite] = useState<number | "new" | null>(null);

  const [usersList, setUsersList] = useState<Creator[]>([]);
  const [contentsList, setContentsList] = useState<Content[]>([]);
  const [report, setReport] = useState<Report | null>(null);

  // State untuk filter bulan laporan
  const [filterBulan, setFilterBulan] = useState<string>("");

  const [settingsForm, setSettingsForm] = useState<SettingsForm>({
    paypal_fee_pct: "",
    idr_rate: "",
    company_address: "",
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Panel Pendapatan & Payout satu kreator (data null = sedang dimuat).
  const [earningsPanel, setEarningsPanel] = useState<{
    user: Creator;
    data: CreatorEarnings | null;
    error: string;
  } | null>(null);
  const [payoutForm, setPayoutForm] = useState<PayoutForm>({
    period_month: "",
    note: "",
    paid_at: "",
  });
  const [savingPayout, setSavingPayout] = useState(false);
  const [deletingPayoutId, setDeletingPayoutId] = useState<number | null>(null);
  const [notifyingPayoutId, setNotifyingPayoutId] = useState<number | null>(null);
  const [uploadingDrivePayoutId, setUploadingDrivePayoutId] = useState<number | null>(null);
  // Pengganti window.confirm (Modal); {confirmDialog} dirender di akhir halaman.
  const [askConfirm, confirmDialog] = useConfirmDialog();
  const [payoutPesan, setPayoutPesan] = useState({ type: "", text: "" });

  const [pesan, setPesan] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState<number | null>(null);

  const [splitEditor, setSplitEditor] = useState<{ content: Content; rows: SplitRow[] } | null>(
    null
  );
  const [savingSplits, setSavingSplits] = useState(false);
  const [splitError, setSplitError] = useState("");

  const handleLogout = useCallback(() => {
    localStorage.clear();
    router.push("/login");
  }, [router]);

  // Semua endpoint admin wajib membawa token. 401/403 -> login ulang,
  // error lain -> Error berisi `detail` dari server.
  const api = useCallback(
    (path: string, init?: RequestInit) => apiFetch(path, init, handleLogout),
    [handleLogout]
  );

  const fetchInvitations = async () => {
    const data = await api("/invitations");
    setInvitations(data.data);
  };

  const fetchUsers = async () => {
    const data = await api("/users/");
    setUsersList(data.data);
  };

  const fetchContents = async () => {
    const data = await api("/contents/");
    setContentsList(data.data);
  };

  const fetchReports = async () => {
    const data: { data: Report } = await api("/admin-reports/");
    setReport(data.data);
    // Default: bulan terbaru (by_month urut dari yang terbaru). Pilihan admin
    // dipertahankan selama bulan itu masih ada.
    const months = data.data.by_month.map((m) => m.month);
    setFilterBulan((current) =>
      current && months.includes(current) ? current : (months[0] ?? "")
    );
  };

  const fetchSettings = async () => {
    const data = await api("/settings");
    setSettingsForm({
      paypal_fee_pct: String(data.paypal_fee_pct),
      idr_rate: String(data.idr_rate),
      company_address: data.company_address,
    });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token || role !== "Admin") {
      router.push("/login");
      return;
    }

    setAdminName(localStorage.getItem("name") || "Admin");
    Promise.all([
      fetchInvitations(),
      fetchUsers(),
      fetchContents(),
      fetchReports(),
      fetchSettings(),
    ])
      .catch((err) => setPesan({ type: "error", text: errMsg(err) }))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const switchTab = (tab: Tab) => {
    setActiveTab(tab);
    setPesan({ type: "", text: "" });
  };

  // ==========================================================================
  // UNDANGAN
  // ==========================================================================

  // Kirim (atau kirim ulang) undangan. sent=false berarti SMTP belum diisi:
  // undangan tetap dibuat, link-nya hanya tercetak di log backend.
  const sendInvite = async (email: string) => {
    const data = await api("/invitations", { method: "POST", body: JSON.stringify({ email }) });
    setPesan(
      data.sent
        ? { type: "success", text: data.message }
        : {
            type: "warning",
            text: `${data.message} Email belum terkirim (SMTP belum dikonfigurasi).`,
          }
    );
  };

  const runInviteAction = async (busyKey: number | "new", action: () => Promise<void>) => {
    setBusyInvite(busyKey);
    setPesan({ type: "", text: "" });
    try {
      await action();
      return true;
    } catch (err) {
      setPesan({ type: "error", text: errMsg(err) });
      return false;
    } finally {
      // Juga setelah gagal: undangan bisa sudah tersimpan walau email gagal terkirim.
      await fetchInvitations().catch(() => {});
      setBusyInvite(null);
    }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await runInviteAction("new", () => sendInvite(inviteEmail.trim()))) setInviteEmail("");
  };

  const handleResendInvite = (inv: Invitation) =>
    runInviteAction(inv.id, () => sendInvite(inv.email));

  const handleCancelInvite = async (inv: Invitation) => {
    const confirmed = await askConfirm({
      title: "Batalkan undangan?",
      message: `Undangan untuk ${inv.email} dibatalkan. Link di email tidak akan bisa dipakai lagi.`,
      confirmLabel: "Batalkan undangan",
      danger: true,
    });
    if (!confirmed) return;
    runInviteAction(inv.id, async () => {
      const data = await api(`/invitations/${inv.id}`, { method: "DELETE" });
      setPesan({ type: "success", text: data.message });
    });
  };

  // ==========================================================================
  // KREATOR & PENDAFTAR
  // ==========================================================================

  const pendingUsers = usersList.filter((u) => u.account_status === "Pending");
  const pendingCount = invitations.length + pendingUsers.length;
  const creators = usersList.filter((u) => u.account_status !== "Pending");
  const activeCreators = usersList.filter((u) => u.account_status === "Active");

  const linkedCount: Record<number, number> = {};
  contentsList.forEach((c) =>
    c.splits.forEach((s) => {
      linkedCount[s.user_id] = (linkedCount[s.user_id] || 0) + 1;
    })
  );

  const updateUser = (id: number, body: Record<string, string>) =>
    api(`/users/${id}`, { method: "PUT", body: JSON.stringify(body) });

  const runUserAction = async (
    user: Creator,
    action: () => Promise<unknown>,
    successText: string
  ) => {
    setBusyId(user.id);
    setPesan({ type: "", text: "" });
    try {
      await action();
      setPesan({ type: "success", text: successText });
      await Promise.all([fetchUsers(), fetchContents()]);
    } catch (err) {
      setPesan({ type: "error", text: errMsg(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = (u: Creator) =>
    runUserAction(
      u,
      () => updateUser(u.id, { account_status: "Active" }),
      `${u.name} disetujui dan sekarang bisa login.`
    );

  const handleReject = async (u: Creator) => {
    const confirmed = await askConfirm({
      title: "Tolak pendaftaran?",
      message: `Pendaftaran ${u.name} (${u.email}) ditolak dan akunnya dihapus permanen.`,
      confirmLabel: "Tolak",
      danger: true,
    });
    if (!confirmed) return;
    runUserAction(
      u,
      () => api(`/users/${u.id}`, { method: "DELETE" }),
      `Pendaftaran ${u.name} ditolak.`
    );
  };

  // runUserAction memuat ulang daftar kreator dan konten: split kreator ini
  // ikut terhapus di backend.
  const handleDelete = async (u: Creator) => {
    const linked = linkedCount[u.id] || 0;
    const linkedText =
      linked > 0
        ? `Tertaut ke ${linked} konten; split-nya di konten tersebut ikut dihapus.`
        : "Belum tertaut ke konten mana pun.";
    const confirmed = await askConfirm({
      title: "Hapus akun kreator?",
      message:
        `Akun ${u.name} (${u.email}) dihapus secara permanen.\n\n${linkedText}\n` +
        "Riwayat payout kreator ini juga ikut dihapus. Tindakan ini tidak bisa dibatalkan.",
      confirmLabel: "Hapus permanen",
      danger: true,
    });
    if (!confirmed) return;
    runUserAction(u, () => api(`/users/${u.id}`, { method: "DELETE" }), `Akun ${u.name} dihapus.`);
  };

  const handleJobChange = (u: Creator, jobTitle: string) =>
    runUserAction(
      u,
      () => updateUser(u.id, { job_title: jobTitle }),
      `Job title ${u.name} diperbarui.`
    );

  const handleToggleStatus = async (u: Creator) => {
    const next = u.account_status === "Active" ? "Inactive" : "Active";
    if (
      next === "Inactive" &&
      !(await askConfirm({
        title: "Nonaktifkan kreator?",
        message: `${u.name} tidak akan bisa login sampai diaktifkan lagi.`,
        confirmLabel: "Nonaktifkan",
        danger: true,
      }))
    )
      return;
    runUserAction(
      u,
      () => updateUser(u.id, { account_status: next }),
      next === "Active" ? `${u.name} diaktifkan.` : `${u.name} dinonaktifkan.`
    );
  };

  // ==========================================================================
  // PENDAPATAN & PAYOUT KREATOR
  // ==========================================================================

  const loadEarnings = async (u: Creator) => {
    try {
      const data: CreatorEarnings = await api(`/users/${u.id}/earnings`);
      // Abaikan respons kalau panel sudah ditutup / pindah ke kreator lain.
      setEarningsPanel((p) => (p && p.user.id === u.id ? { user: u, data, error: "" } : p));
      // Default: bulan tertua yang belum dibayar, supaya dibayar berurutan.
      setPayoutForm({
        period_month: payableMonths(data.months)[0]?.month ?? "",
        note: "",
        paid_at: todayIso(),
      });
    } catch (err) {
      setEarningsPanel((p) => (p && p.user.id === u.id ? { ...p, error: errMsg(err) } : p));
    }
  };

  const openEarnings = (u: Creator) => {
    setEarningsPanel({ user: u, data: null, error: "" });
    setPayoutPesan({ type: "", text: "" });
    loadEarnings(u);
  };

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!earningsPanel) return;
    const { user } = earningsPanel;
    setSavingPayout(true);
    setPayoutPesan({ type: "", text: "" });
    try {
      const data = await api("/payouts", {
        method: "POST",
        // Jumlah tidak dikirim: dihitung backend dari bagian kreator bulan itu.
        body: JSON.stringify({
          user_id: user.id,
          period_month: payoutForm.period_month,
          note: payoutForm.note.trim() || null,
          paid_at: payoutForm.paid_at || null,
        }),
      });
      // Payout tetap tercatat walau email notifikasinya gagal.
      // Payout tetap tercatat walau email atau arsip Drive-nya gagal.
      setPayoutPesan({
        type: data.notified && data.drive_saved ? "success" : "warning",
        text: data.message,
      });
      await loadEarnings(user);
    } catch (err) {
      setPayoutPesan({ type: "error", text: errMsg(err) });
    } finally {
      setSavingPayout(false);
    }
  };

  const handleRetryDriveUpload = async (p: Payout) => {
    if (!earningsPanel) return;
    const { user } = earningsPanel;
    setUploadingDrivePayoutId(p.id);
    setPayoutPesan({ type: "", text: "" });
    try {
      const data = await api(`/payouts/${p.id}/drive`, { method: "POST" });
      setPayoutPesan({ type: "success", text: data.message });
      await loadEarnings(user);
    } catch (err) {
      setPayoutPesan({ type: "error", text: errMsg(err) });
    } finally {
      setUploadingDrivePayoutId(null);
    }
  };

  const handleResendPayoutEmail = async (p: Payout) => {
    if (!earningsPanel) return;
    const { user } = earningsPanel;
    setNotifyingPayoutId(p.id);
    setPayoutPesan({ type: "", text: "" });
    try {
      const data = await api(`/payouts/${p.id}/notify`, { method: "POST" });
      setPayoutPesan({ type: "success", text: data.message });
      await loadEarnings(user);
    } catch (err) {
      setPayoutPesan({ type: "error", text: errMsg(err) });
    } finally {
      setNotifyingPayoutId(null);
    }
  };

  const handleDeletePayout = async (p: Payout) => {
    if (!earningsPanel) return;
    const confirmed = await askConfirm({
      title: "Hapus payout?",
      message:
        `Payout ${p.period_month ? `${formatMonth(p.period_month)} ` : ""}` +
        `${formatUsd(p.amount_usd)} tanggal ${formatDate(p.paid_at)} akan dihapus.\n\n` +
        "Gunakan hanya untuk koreksi salah input. Saldo tertunda kreator akan bertambah lagi" +
        (p.period_month ? " dan bulan itu bisa dicatat ulang." : ".") +
        (p.drive_file_id ? " Slip di Google Drive ikut dihapus." : ""),
      confirmLabel: "Hapus payout",
      danger: true,
    });
    if (!confirmed) return;
    const { user } = earningsPanel;
    setDeletingPayoutId(p.id);
    setPayoutPesan({ type: "", text: "" });
    try {
      const data = await api(`/payouts/${p.id}`, { method: "DELETE" });
      setPayoutPesan({ type: "success", text: data.message });
      await loadEarnings(user);
    } catch (err) {
      setPayoutPesan({ type: "error", text: errMsg(err) });
    } finally {
      setDeletingPayoutId(null);
    }
  };

  // ==========================================================================
  // PENGATURAN
  // ==========================================================================

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setPesan({ type: "", text: "" });
    try {
      const data = await api("/settings", {
        method: "PUT",
        body: JSON.stringify({
          paypal_fee_pct: Number(settingsForm.paypal_fee_pct),
          idr_rate: Number(settingsForm.idr_rate),
          company_address: settingsForm.company_address,
        }),
      });
      setSettingsForm({
        paypal_fee_pct: String(data.data.paypal_fee_pct),
        idr_rate: String(data.data.idr_rate),
        company_address: data.data.company_address,
      });
      setPesan({ type: "success", text: data.message });
      // Gross/net konten dan laporan bergantung pada fee PayPal.
      await Promise.all([fetchContents(), fetchReports()]);
    } catch (err) {
      setPesan({ type: "error", text: errMsg(err) });
    } finally {
      setSavingSettings(false);
    }
  };

  // ==========================================================================
  // KONTEN & SPLIT
  // ==========================================================================

  const lastSynced = contentsList.reduce<string | null>(
    (latest, c) =>
      c.last_synced_at && (!latest || c.last_synced_at > latest) ? c.last_synced_at : latest,
    null
  );

  const openSplitEditor = (content: Content) => {
    const current = new Map(content.splits.map((s) => [s.user_id, s.split_percentage]));
    setSplitError("");
    setSplitEditor({
      content,
      rows: activeCreators.map((u) => ({
        user_id: u.id,
        name: u.name,
        checked: current.has(u.id),
        percentage: current.has(u.id) ? String(current.get(u.id)) : "",
      })),
    });
  };

  const updateSplitRow = (userId: number, patch: Partial<SplitRow>) =>
    setSplitEditor(
      (ed) =>
        ed && {
          ...ed,
          rows: ed.rows.map((r) => (r.user_id === userId ? { ...r, ...patch } : r)),
        }
    );

  const checkedRows = splitEditor ? splitEditor.rows.filter((r) => r.checked) : [];
  const splitTotal = roundPct(checkedRows.reduce((sum, r) => sum + (Number(r.percentage) || 0), 0));
  const hasEmptyPct = checkedRows.some((r) => !(Number(r.percentage) > 0));
  const overLimit = splitTotal > MAX_CREATOR_SPLIT;
  // Split ke kreator yang tidak Active tidak bisa dipertahankan (backend hanya
  // menerima kreator Active), jadi akan hilang saat disimpan.
  const droppedSplits = splitEditor
    ? splitEditor.content.splits.filter((s) => !activeCreators.some((u) => u.id === s.user_id))
    : [];

  const handleSaveSplits = async () => {
    if (!splitEditor) return;
    if (hasEmptyPct) {
      setSplitError("Isi persentase lebih dari 0 untuk setiap kreator yang dicentang.");
      return;
    }
    if (overLimit) {
      setSplitError(`Total kreator maksimal ${MAX_CREATOR_SPLIT}%.`);
      return;
    }
    setSavingSplits(true);
    setSplitError("");
    try {
      const data = await api(`/contents/${splitEditor.content.id}/splits`, {
        method: "PUT",
        body: JSON.stringify({
          splits: checkedRows.map((r) => ({
            user_id: r.user_id,
            split_percentage: Number(r.percentage),
          })),
        }),
      });
      setContentsList((list) => list.map((c) => (c.id === data.data.id ? data.data : c)));
      setPesan({ type: "success", text: `Split ${splitEditor.content.name} disimpan.` });
      setSplitEditor(null);
    } catch (err) {
      setSplitError(errMsg(err));
    } finally {
      setSavingSplits(false);
    }
  };

  // ==========================================================================
  // LAPORAN
  // ==========================================================================

  // Semua angka sudah dihitung backend (earnings.admin_overview): per bulan
  // (urut terbaru) dengan rincian per konten, plus total keseluruhan.
  const reportMonths = report?.by_month ?? [];
  const availableMonths = reportMonths.map((m) => m.month);
  const shownMonths = filterBulan
    ? reportMonths.filter((m) => m.month === filterBulan)
    : reportMonths;
  const shownTotals: MoneyTotals | null = filterBulan
    ? (shownMonths[0] ?? null)
    : (report?.totals ?? null);

  const earningsData = earningsPanel?.data ?? null;
  // Selama ada aksi payout berjalan, modal tidak bisa ditutup (backdrop/Escape/Tutup).
  const payoutBusy =
    savingPayout ||
    deletingPayoutId !== null ||
    notifyingPayoutId !== null ||
    uploadingDrivePayoutId !== null;
  const periodOptions = earningsData ? payableMonths(earningsData.months) : [];
  const selectedPeriod = periodOptions.find((m) => m.month === payoutForm.period_month) ?? null;
  // Sama dengan syarat POST /payouts di backend.
  const canRecordPayout =
    !!earningsData?.payout_method &&
    earningsPanel?.user.account_status === "Active" &&
    periodOptions.length > 0;

  const navItems: NavItem<Tab>[] = [
    { key: "undangan", label: "Undangan & Pendaftar", icon: UserPlus, badge: pendingCount },
    { key: "kreator", label: "Kreator", icon: Users },
    { key: "konten", label: "Konten", icon: Package },
    { key: "laporan", label: "Laporan Penjualan", icon: ChartColumn },
    { key: "pengaturan", label: "Pengaturan", icon: Settings },
  ];

  const selectTab = (tab: Tab) => {
    switchTab(tab);
    // Laporan dimuat ulang setiap kali tab-nya dibuka.
    if (tab === "laporan") {
      fetchReports().catch((err) => setPesan({ type: "error", text: errMsg(err) }));
    }
  };

  return (
    <PortalShell
      caption="Creator Portal · Admin"
      items={navItems}
      active={activeTab}
      onSelect={selectTab}
      accountName={adminName}
      accountRole="Admin"
      onLogout={handleLogout}
    >
      {loading ? (
        <LoadingRegion>
          <div className="max-w-5xl space-y-6">
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
            <SkeletonTable rows={5} />
          </div>
        </LoadingRegion>
      ) : (
        <div className="space-y-6">
          {pesan.text && <Alert tone={alertTone(pesan.type)}>{pesan.text}</Alert>}

          {/* TAB UNDANGAN & PENDAFTAR */}
          {activeTab === "undangan" && (
            <div className="max-w-5xl space-y-6">
              <PageHeader
                title="Undangan & Pendaftar"
                description="Kreator hanya bisa mendaftar lewat link undangan yang berlaku 7 hari."
              />

              <Card>
                <form
                  onSubmit={handleInviteSubmit}
                  className="flex flex-col gap-3 p-5 sm:flex-row md:p-6"
                >
                  <Input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="email@kreator.com"
                    aria-label="Email kreator yang diundang"
                    className="sm:flex-1"
                  />
                  <Button
                    type="submit"
                    icon={Send}
                    loading={busyInvite === "new"}
                    disabled={busyInvite !== null}
                  >
                    {busyInvite === "new" ? "Mengirim..." : "Kirim undangan"}
                  </Button>
                </form>
              </Card>

              <Card>
                <CardHeader title="Undangan belum dipakai" />
                <Table>
                  <THead>
                    <tr>
                      <TH>Email</TH>
                      <TH>Dikirim</TH>
                      <TH>Kedaluwarsa</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {invitations.length === 0 ? (
                      <TableEmpty colSpan={4}>Tidak ada undangan yang belum dipakai.</TableEmpty>
                    ) : (
                      invitations.map((inv) => (
                        <TR key={inv.id}>
                          <TD className="font-bold">{inv.email}</TD>
                          <TD className="whitespace-nowrap text-ink-muted">
                            {formatDateTime(inv.created_at)}
                          </TD>
                          <TD>
                            <div className="flex flex-wrap items-center gap-2 whitespace-nowrap text-ink-muted">
                              {formatDateTime(inv.expires_at)}
                              {inv.expired && <Badge tone="danger">Kedaluwarsa</Badge>}
                            </div>
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={RefreshCw}
                                loading={busyInvite === inv.id}
                                onClick={() => handleResendInvite(inv)}
                                disabled={busyInvite !== null}
                              >
                                {busyInvite === inv.id ? "Memproses..." : "Kirim ulang"}
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={X}
                                onClick={() => handleCancelInvite(inv)}
                                disabled={busyInvite !== null}
                              >
                                Batalkan
                              </Button>
                            </div>
                          </TD>
                        </TR>
                      ))
                    )}
                  </TBody>
                </Table>
              </Card>

              <Card>
                <CardHeader
                  title="Pendaftar menunggu persetujuan"
                  description="Kreator yang sudah mengisi form undangan. Setujui agar bisa masuk."
                />
                <Table>
                  <THead>
                    <tr>
                      <TH>Nama</TH>
                      <TH>Username</TH>
                      <TH>Email</TH>
                      <TH>Jabatan</TH>
                      <TH>Tanggal daftar</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {pendingUsers.length === 0 ? (
                      <TableEmpty colSpan={6}>
                        Tidak ada pendaftar yang menunggu persetujuan.
                      </TableEmpty>
                    ) : (
                      pendingUsers.map((u) => (
                        <TR key={u.id}>
                          <TD className="font-bold">{u.name}</TD>
                          <TD className="text-ink-muted">{u.username || "-"}</TD>
                          <TD className="text-ink-muted">{u.email}</TD>
                          <TD className="text-ink-muted">{u.job_title || "-"}</TD>
                          <TD className="whitespace-nowrap text-ink-muted">
                            {formatDate(u.created_at)}
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                size="sm"
                                icon={Check}
                                onClick={() => handleApprove(u)}
                                disabled={busyId === u.id}
                              >
                                Setujui
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={X}
                                onClick={() => handleReject(u)}
                                disabled={busyId === u.id}
                              >
                                Tolak
                              </Button>
                            </div>
                          </TD>
                        </TR>
                      ))
                    )}
                  </TBody>
                </Table>
              </Card>
            </div>
          )}

          {/* TAB KREATOR */}
          {activeTab === "kreator" && (
            <div className="max-w-6xl space-y-6">
              <PageHeader
                title="Kreator"
                description="Kreator nonaktif tidak bisa masuk dan tidak bisa ditautkan ke konten baru."
              />
              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Nama</TH>
                      <TH>Username</TH>
                      <TH>Email</TH>
                      <TH>Jabatan</TH>
                      <TH>Status</TH>
                      <TH align="center">Konten</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {creators.length === 0 ? (
                      <TableEmpty colSpan={7}>Belum ada kreator yang disetujui.</TableEmpty>
                    ) : (
                      creators.map((u) => {
                        const isActive = u.account_status === "Active";
                        return (
                          <TR key={u.id}>
                            <TD className="font-bold">{u.name}</TD>
                            <TD className="text-ink-muted">{u.username || "-"}</TD>
                            <TD className="text-ink-muted">{u.email}</TD>
                            <TD>
                              <Select
                                uiSize="sm"
                                wrapperClassName="w-36"
                                aria-label={`Jabatan ${u.name}`}
                                value={u.job_title || ""}
                                disabled={busyId === u.id}
                                onChange={(e) => handleJobChange(u, e.target.value)}
                              >
                                {!JOB_OPTIONS.includes(u.job_title || "") && (
                                  <option value={u.job_title || ""} disabled>
                                    {u.job_title || "-"}
                                  </option>
                                )}
                                {JOB_OPTIONS.map((j) => (
                                  <option key={j} value={j}>
                                    {j}
                                  </option>
                                ))}
                              </Select>
                            </TD>
                            <TD>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                disabled={busyId === u.id}
                                title={
                                  isActive ? "Klik untuk menonaktifkan" : "Klik untuk mengaktifkan"
                                }
                                className="rounded-full transition hover:ring-4 hover:ring-brand-600/10 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <AccountStatusBadge status={u.account_status} />
                              </button>
                            </TD>
                            <TD align="center" className="font-bold tabular-nums">
                              {linkedCount[u.id] || 0}
                            </TD>
                            <TD align="center">
                              <div className="flex justify-center gap-2">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  icon={Wallet}
                                  onClick={() => openEarnings(u)}
                                >
                                  Pendapatan & Payout
                                </Button>
                                <Button
                                  variant="danger"
                                  size="sm"
                                  icon={Trash2}
                                  onClick={() => handleDelete(u)}
                                  disabled={busyId === u.id}
                                >
                                  Hapus
                                </Button>
                              </div>
                            </TD>
                          </TR>
                        );
                      })
                    )}
                  </TBody>
                </Table>
              </Card>
            </div>
          )}

          {/* TAB KONTEN (READ-ONLY DARI PATHWAY) */}
          {activeTab === "konten" && (
            <div className="max-w-7xl space-y-6">
              <PageHeader
                title="Konten"
                description={
                  <>
                    Data konten disinkronkan otomatis dari Pathway setiap hari.
                    {lastSynced && ` Terakhir sinkron: ${formatDateTime(lastSynced)}.`} Gross & Net
                    dihitung sejak rilis; Net = 80% gross dikurangi fee PayPal.
                  </>
                }
              />
              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Nama</TH>
                      <TH>Status</TH>
                      <TH>Tipe pack</TH>
                      <TH align="center">Tier</TH>
                      <TH numeric>Harga</TH>
                      <TH>Rilis</TH>
                      <TH numeric>Total unit</TH>
                      <TH numeric>Gross</TH>
                      <TH numeric>Net</TH>
                      <TH>Kreator</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {contentsList.length === 0 ? (
                      <TableEmpty colSpan={11}>Belum ada konten dari Pathway.</TableEmpty>
                    ) : (
                      contentsList.map((c) => (
                        <TR key={c.id} className="align-top">
                          <TD className="font-bold">{c.name}</TD>
                          <TD>
                            <ContentStatusBadge status={c.status} />
                          </TD>
                          <TD className="text-ink-muted">{c.pack_type || "-"}</TD>
                          <TD align="center" className="tabular-nums text-ink-muted">
                            {c.tier ?? "-"}
                          </TD>
                          <TD numeric className="text-ink-muted">
                            {c.price != null ? `$${c.price.toFixed(2)}` : "-"}
                          </TD>
                          <TD className="whitespace-nowrap text-ink-muted">
                            {c.release_date || "-"}
                          </TD>
                          <TD numeric className="font-bold">
                            {c.units_total.toLocaleString("id-ID")}
                          </TD>
                          <TD numeric className="text-ink-muted">
                            {formatUsd(c.gross_usd)}
                          </TD>
                          <TD numeric className="font-bold">
                            {formatUsd(c.net_usd)}
                          </TD>
                          <TD>
                            {c.splits.length === 0 ? (
                              <span className="whitespace-nowrap text-xs font-semibold text-ink-muted">
                                Belum ditautkan
                              </span>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {c.splits.map((s) => (
                                  <Badge key={s.user_id} tone="brand" caps={false}>
                                    {s.user_name} ({s.split_percentage}%)
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </TD>
                          <TD align="center">
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={SlidersHorizontal}
                              onClick={() => openSplitEditor(c)}
                            >
                              Atur split
                            </Button>
                          </TD>
                        </TR>
                      ))
                    )}
                  </TBody>
                </Table>
              </Card>
            </div>
          )}

          {/* TAB LAPORAN (PER BULAN, RINCIAN PER KONTEN) */}
          {activeTab === "laporan" && (
            <div className="max-w-7xl space-y-6">
              <PageHeader
                title="Rekapitulasi Penjualan Bulanan"
                description={
                  <>
                    Net = 80% gross dari Pathway dikurangi fee PayPal{" "}
                    {report ? `${report.paypal_fee_pct}%` : "-"}. Bagian kreator = net × split;
                    sisanya bagian Squareclouds.
                  </>
                }
                actions={
                  <Select
                    aria-label="Filter bulan"
                    wrapperClassName="w-full sm:w-60"
                    value={filterBulan}
                    onChange={(e) => setFilterBulan(e.target.value)}
                  >
                    <option value="">Semua bulan</option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m}>
                        {formatMonth(m)}
                      </option>
                    ))}
                  </Select>
                }
              />

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Bulan / Konten</TH>
                      <TH numeric>Unit</TH>
                      <TH numeric>Gross</TH>
                      <TH numeric>Net</TH>
                      <TH numeric>Bagian kreator</TH>
                      <TH numeric>Squareclouds</TH>
                    </tr>
                  </THead>
                  {shownMonths.length === 0 ? (
                    <TBody>
                      <TableEmpty colSpan={6}>Tidak ada data untuk bulan ini.</TableEmpty>
                    </TBody>
                  ) : (
                    shownMonths.map((m) => (
                      <TBody key={m.month} className="border-b border-border">
                        <TR hover={false} className="bg-brand-600/5">
                          <TD className="font-heading font-black">{formatMonth(m.month)}</TD>
                          <MoneyCells totals={m} strong />
                        </TR>
                        {m.by_content.map((c) => (
                          <TR key={c.content_id} className="align-top">
                            <TD className="pl-8 md:pl-10">
                              <p className="font-bold">{c.name}</p>
                              {c.creators.length === 0 ? (
                                <p className="text-xs font-semibold text-ink-muted">
                                  Tidak ada kreator (100% SC)
                                </p>
                              ) : (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {c.creators.map((cr) => (
                                    <Badge key={cr.user_id} tone="brand" caps={false}>
                                      {cr.name} ({cr.split_pct}%): {formatUsd(cr.share_usd)}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </TD>
                            <MoneyCells totals={c} />
                          </TR>
                        ))}
                      </TBody>
                    ))
                  )}
                  {shownTotals && (
                    <TFoot>
                      <TR hover={false}>
                        <TD className="text-xs font-black uppercase tracking-wide">
                          Total {filterBulan ? formatMonth(filterBulan) : "semua bulan"}
                        </TD>
                        <MoneyCells totals={shownTotals} strong />
                      </TR>
                    </TFoot>
                  )}
                </Table>
              </Card>
            </div>
          )}

          {/* TAB PENGATURAN */}
          {activeTab === "pengaturan" && (
            <div className="max-w-2xl space-y-6">
              <PageHeader
                title="Pengaturan"
                description="Berlaku langsung untuk semua perhitungan pendapatan kreator dan laporan."
              />
              <Card>
                <form onSubmit={handleSaveSettings} className="space-y-5 p-5 md:p-6">
                  <Field
                    label="Fee PayPal (%)"
                    hint="Dipotong saat Pathway membayar Squareclouds: net = 80% gross × (1 − fee)."
                  >
                    <Input
                      type="number"
                      required
                      min="0"
                      max="100"
                      step="any"
                      value={settingsForm.paypal_fee_pct}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, paypal_fee_pct: e.target.value }))
                      }
                    />
                  </Field>
                  <Field
                    label="Kurs IDR (Rp per $1)"
                    hint="Untuk payout bank/e-wallet. Kurs ikut disimpan di tiap payout saat dicatat, jadi payout lama tidak berubah."
                  >
                    <Input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={settingsForm.idr_rate}
                      onChange={(e) => setSettingsForm((s) => ({ ...s, idr_rate: e.target.value }))}
                    />
                  </Field>
                  <Field
                    label="Alamat perusahaan (slip payout)"
                    hint="Tampil di blok pengirim slip PDF, di bawah nama dan email Squareclouds Studio. Maksimal 3 baris; alamat satu baris dipecah per koma. Berlaku untuk slip yang dibuat sesudah disimpan (payout baru, kirim ulang email, upload ulang ke Drive)."
                  >
                    <Textarea
                      required
                      rows={4}
                      maxLength={300}
                      value={settingsForm.company_address}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, company_address: e.target.value }))
                      }
                    />
                  </Field>
                  <Button
                    type="submit"
                    icon={Save}
                    loading={savingSettings}
                    disabled={savingSettings}
                  >
                    {savingSettings ? "Menyimpan..." : "Simpan"}
                  </Button>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* MODAL PENDAPATAN & PAYOUT */}
      {earningsPanel && (
        <Modal
          title="Pendapatan & Payout"
          subtitle={`${earningsPanel.user.name} · ${earningsPanel.user.email}`}
          onClose={() => setEarningsPanel(null)}
          isProcessing={payoutBusy}
          width="max-w-5xl"
        >
          {earningsPanel.error ? (
            <Alert tone="error">{earningsPanel.error}</Alert>
          ) : !earningsData ? (
            <LoadingRegion>
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                  <Skeleton className="h-24" />
                </div>
                <Skeleton className="h-28" />
                <Skeleton className="h-48" />
              </div>
            </LoadingRegion>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    [
                      "Total diperoleh",
                      earningsData.total_earned_usd,
                      earningsData.total_earned_idr,
                    ],
                    ["Sudah dibayar", earningsData.total_paid_usd, earningsData.total_paid_idr],
                    ["Saldo tertunda", earningsData.outstanding_usd, earningsData.outstanding_idr],
                  ] as const
                ).map(([label, usd, idr]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-border bg-surface-muted p-4"
                  >
                    <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
                      {label}
                    </p>
                    <p className="mt-1 font-heading text-2xl font-black tabular-nums text-ink">
                      {formatUsd(usd)}
                    </p>
                    {idr !== null && (
                      <p className="text-xs font-semibold tabular-nums text-ink-muted">
                        ≈ {formatIDR(idr)}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {!earningsData.payout_method && (
                <Alert tone="warning">
                  Kreator ini belum mengisi metode payout, jadi pembayaran belum bisa dicatat. Minta
                  kreator mengisinya di dashboard mereka.
                </Alert>
              )}
              {earningsPanel.user.account_status !== "Active" && (
                <Alert tone="warning">
                  Kreator nonaktif: pembayaran hanya bisa dicatat untuk kreator berstatus Active.
                </Alert>
              )}

              {earningsData.payout_method && (
                <section className="rounded-2xl border border-border p-4">
                  <h4 className={SECTION_TITLE}>Data payout</h4>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
                    <dt className="text-ink-muted">Metode</dt>
                    <dd className="font-bold">{PAYOUT_METHOD_LABEL[earningsData.payout_method]}</dd>
                    {PAYOUT_FIELDS[earningsData.payout_method].map((f) => (
                      <Fragment key={f}>
                        <dt className="text-ink-muted">{PAYOUT_FIELD_LABEL[f]}</dt>
                        <dd className="select-all break-all font-bold tabular-nums">
                          {earningsData.payout_details?.[f] || "-"}
                        </dd>
                      </Fragment>
                    ))}
                  </dl>
                </section>
              )}

              <section>
                <h4 className={SECTION_TITLE}>Per konten (sejak rilis)</h4>
                <div className="overflow-hidden rounded-2xl border border-border">
                  <Table dense>
                    <THead>
                      <tr>
                        <TH>Konten</TH>
                        <TH numeric>Unit</TH>
                        <TH numeric>Gross</TH>
                        <TH numeric>Net</TH>
                        <TH numeric>Split</TH>
                        <TH numeric>Bagian kreator</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {earningsData.by_content.length === 0 ? (
                        <TableEmpty colSpan={6}>Belum tertaut ke konten mana pun.</TableEmpty>
                      ) : (
                        earningsData.by_content.map((c) => (
                          <TR key={c.content_id}>
                            <TD className="font-bold">{c.name}</TD>
                            <TD numeric>{c.units.toLocaleString("id-ID")}</TD>
                            <TD numeric>{formatUsd(c.gross_usd)}</TD>
                            <TD numeric>{formatUsd(c.net_usd)}</TD>
                            <TD numeric>{c.split_pct}%</TD>
                            <TD numeric className="font-black text-success">
                              {formatUsd(c.share_usd)}
                            </TD>
                          </TR>
                        ))
                      )}
                    </TBody>
                  </Table>
                </div>
              </section>

              <form
                onSubmit={handleRecordPayout}
                className="space-y-4 rounded-2xl border border-brand-600/20 bg-brand-600/[0.04] p-4 md:p-5"
              >
                <h4 className={SECTION_TITLE}>Catat pembayaran</h4>
                <div>
                  <Field label="Periode">
                    <Select
                      required
                      disabled={!canRecordPayout}
                      value={payoutForm.period_month}
                      onChange={(e) =>
                        setPayoutForm((f) => ({ ...f, period_month: e.target.value }))
                      }
                    >
                      {periodOptions.length === 0 ? (
                        <option value="">Tidak ada bulan yang bisa dibayar</option>
                      ) : (
                        periodOptions.map((m) => (
                          <option key={m.month} value={m.month}>
                            {periodOptionLabel(m)}
                          </option>
                        ))
                      )}
                    </Select>
                  </Field>
                  {selectedPeriod && (
                    <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-surface">
                      <p className="px-4 pt-3 text-xs font-bold text-ink-muted">
                        Akan dicatat: bagian kreator {formatMonth(selectedPeriod.month)} per konten
                      </p>
                      <PayoutItemsTable
                        items={selectedPeriod.items}
                        totalUsd={selectedPeriod.share_usd}
                        totalIdr={selectedPeriod.share_idr}
                        idrRate={selectedPeriod.share_idr !== null ? earningsData.idr_rate : null}
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Field label="Tanggal bayar">
                    <Input
                      type="date"
                      required
                      disabled={!canRecordPayout}
                      value={payoutForm.paid_at}
                      onChange={(e) => setPayoutForm((f) => ({ ...f, paid_at: e.target.value }))}
                    />
                  </Field>
                  <Field label="Catatan">
                    <Input
                      type="text"
                      disabled={!canRecordPayout}
                      value={payoutForm.note}
                      onChange={(e) => setPayoutForm((f) => ({ ...f, note: e.target.value }))}
                      placeholder="Opsional, terlihat oleh kreator"
                    />
                  </Field>
                </div>
                <p className="text-xs leading-relaxed text-ink-muted">
                  Satu payout per bulan; jumlahnya dihitung otomatis dari bagian kreator di bulan
                  itu. Hanya bulan yang sudah lengkap dan belum dibayar yang bisa dipilih (bulan
                  berjalan belum). Payout bank/e-wallet dicatat juga dalam rupiah dengan kurs{" "}
                  {formatIDR(earningsData.idr_rate)}/$.
                </p>
                {payoutPesan.text && (
                  <Alert tone={alertTone(payoutPesan.type)}>{payoutPesan.text}</Alert>
                )}
                <Button
                  type="submit"
                  icon={Banknote}
                  loading={savingPayout}
                  disabled={!canRecordPayout || savingPayout}
                >
                  {savingPayout ? "Menyimpan..." : "Catat pembayaran"}
                </Button>
              </form>

              <section>
                <h4 className={SECTION_TITLE}>Riwayat payout</h4>
                <div className="overflow-hidden rounded-2xl border border-border">
                  <Table dense>
                    <THead>
                      <tr>
                        <TH>Periode</TH>
                        <TH>Tanggal</TH>
                        <TH numeric>Jumlah</TH>
                        <TH numeric>Rupiah</TH>
                        <TH>Tujuan</TH>
                        <TH>Catatan</TH>
                        <TH>Email & Drive</TH>
                        <TH>
                          <span className="sr-only">Aksi</span>
                        </TH>
                      </tr>
                    </THead>
                    <TBody>
                      {earningsData.payouts.length === 0 ? (
                        <TableEmpty colSpan={8}>Belum ada payout.</TableEmpty>
                      ) : (
                        earningsData.payouts.map((p) => (
                          <TR key={p.id} className="align-top">
                            <TD className="whitespace-nowrap font-bold">
                              {p.period_month ? formatMonth(p.period_month) : "-"}
                            </TD>
                            <TD className="whitespace-nowrap text-ink-muted">
                              {formatDate(p.paid_at)}
                            </TD>
                            <TD numeric className="font-black">
                              {formatUsd(p.amount_usd)}
                            </TD>
                            <TD numeric>
                              {p.amount_idr !== null ? (
                                <>
                                  {formatIDR(p.amount_idr)}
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
                            <TD>
                              <span className="font-bold">
                                {PAYOUT_METHOD_LABEL[p.method] || p.method}
                              </span>
                              <span className="block break-all text-xs text-ink-muted">
                                {payoutDetailsText(p.method, p.details)}
                              </span>
                            </TD>
                            <TD className="text-ink-muted">{p.note || "-"}</TD>
                            <TD>
                              <div className="flex flex-col items-start gap-1.5">
                                {p.notified_at ? (
                                  <span title={`Terkirim ${formatDateTime(p.notified_at)}`}>
                                    <Badge tone="success" icon={MailCheck}>
                                      Email terkirim
                                    </Badge>
                                  </span>
                                ) : (
                                  <>
                                    <Badge tone="danger" icon={MailX}>
                                      Email gagal
                                    </Badge>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      icon={RefreshCw}
                                      loading={notifyingPayoutId === p.id}
                                      onClick={() => handleResendPayoutEmail(p)}
                                      disabled={notifyingPayoutId !== null}
                                    >
                                      {notifyingPayoutId === p.id
                                        ? "Mengirim..."
                                        : "Kirim ulang email"}
                                    </Button>
                                  </>
                                )}
                                {p.drive_file_id ? (
                                  <a
                                    href={`https://drive.google.com/file/d/${encodeURIComponent(p.drive_file_id)}/view`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Buka slip di Google Drive"
                                    className="rounded-full transition hover:ring-4 hover:ring-success/15"
                                  >
                                    <Badge tone="success" icon={ExternalLink}>
                                      Drive: tersimpan
                                    </Badge>
                                  </a>
                                ) : (
                                  <>
                                    <Badge tone="danger" icon={TriangleAlert}>
                                      Drive: gagal
                                    </Badge>
                                    <Button
                                      variant="secondary"
                                      size="sm"
                                      icon={Upload}
                                      loading={uploadingDrivePayoutId === p.id}
                                      onClick={() => handleRetryDriveUpload(p)}
                                      disabled={uploadingDrivePayoutId !== null}
                                    >
                                      {uploadingDrivePayoutId === p.id
                                        ? "Mengupload..."
                                        : "Upload ulang"}
                                    </Button>
                                  </>
                                )}
                              </div>
                            </TD>
                            <TD align="right">
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                loading={deletingPayoutId === p.id}
                                onClick={() => handleDeletePayout(p)}
                                disabled={deletingPayoutId !== null}
                              >
                                {deletingPayoutId === p.id ? "Menghapus..." : "Hapus"}
                              </Button>
                            </TD>
                          </TR>
                        ))
                      )}
                    </TBody>
                  </Table>
                </div>
              </section>
            </div>
          )}
        </Modal>
      )}

      {/* MODAL ATUR SPLIT */}
      {splitEditor && (
        <Modal
          title="Atur Split"
          subtitle={splitEditor.content.name}
          onClose={() => setSplitEditor(null)}
          isProcessing={savingSplits}
          width="max-w-lg"
          footer={
            <div className="flex gap-3">
              <Button
                icon={Save}
                loading={savingSplits}
                onClick={handleSaveSplits}
                disabled={savingSplits || overLimit || hasEmptyPct}
                className="flex-1"
              >
                {savingSplits ? "Menyimpan..." : "Simpan"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => setSplitEditor(null)}
                disabled={savingSplits}
              >
                Batal
              </Button>
            </div>
          }
        >
          {droppedSplits.length > 0 && (
            <Alert tone="warning" className="mb-4">
              Split untuk kreator yang tidak aktif akan dihapus saat disimpan:{" "}
              {droppedSplits.map((s) => `${s.user_name} (${s.split_percentage}%)`).join(", ")}.
            </Alert>
          )}

          {splitEditor.rows.length === 0 ? (
            <EmptyState compact icon={Users} title="Belum ada kreator aktif." />
          ) : (
            <div className="space-y-2">
              {splitEditor.rows.map((r) => (
                <label
                  key={r.user_id}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2 transition ${
                    r.checked
                      ? "border-brand-600/30 bg-brand-600/5"
                      : "border-border hover:bg-surface-muted"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={r.checked}
                    onChange={(e) => updateSplitRow(r.user_id, { checked: e.target.checked })}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <span className="flex-1 text-sm font-bold">{r.name}</span>
                  <Input
                    type="number"
                    uiSize="sm"
                    min="0"
                    max={MAX_CREATOR_SPLIT}
                    step="0.1"
                    disabled={!r.checked}
                    aria-label={`Persentase ${r.name}`}
                    value={r.percentage}
                    onChange={(e) => updateSplitRow(r.user_id, { percentage: e.target.value })}
                    fullWidth={false}
                    className="w-20 text-right font-bold tabular-nums"
                  />
                  <span className="text-sm text-ink-muted">%</span>
                </label>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-1 border-t border-border pt-4 text-sm">
            <div className="flex justify-between font-bold">
              <span className="text-ink-muted">Total kreator</span>
              <span className={`tabular-nums ${overLimit ? "text-danger" : "text-ink"}`}>
                {splitTotal}% / {MAX_CREATOR_SPLIT}%
              </span>
            </div>
            <div className="flex justify-between font-bold">
              <span className="text-ink-muted">Squareclouds</span>
              <span className="tabular-nums text-brand-600">{roundPct(100 - splitTotal)}%</span>
            </div>
            {overLimit && (
              <p className="text-xs font-bold text-danger">
                Total kreator melebihi {MAX_CREATOR_SPLIT}%. Kurangi persentasenya.
              </p>
            )}
          </div>

          {splitError && (
            <Alert tone="error" className="mt-4">
              {splitError}
            </Alert>
          )}
        </Modal>
      )}

      {confirmDialog}
    </PortalShell>
  );
}
