"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  BriefcaseBusiness,
  Handshake,
  Images,
  LayoutDashboard,
  Pencil,
  Plus,
  Save,
  Store,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Alert, alertTone } from "@/components/portal/Alert";
import { Badge } from "@/components/portal/Badge";
import { Button } from "@/components/portal/Button";
import { Card } from "@/components/portal/Card";
import { Field, Input, Select, Textarea } from "@/components/portal/Field";
import { Modal, useConfirmDialog } from "@/components/portal/Modal";
import { PageHeader } from "@/components/portal/PageHeader";
import { type NavItem, PortalShell } from "@/components/portal/PortalShell";
import { LoadingRegion, Skeleton, SkeletonTable } from "@/components/portal/Skeleton";
import { TBody, TD, TH, THead, TR, Table, TableEmpty } from "@/components/portal/Table";

// Kunci tab tetap; label hanya untuk tampilan sidebar.
const NAV_ITEMS: NavItem<string>[] = [
  { key: "commission", label: "Commission", icon: BriefcaseBusiness },
  { key: "marketplaces", label: "Marketplace", icon: Store },
  { key: "premades", label: "Premade", icon: Boxes },
  { key: "exhibitions", label: "Exhibition", icon: Images },
  { key: "team", label: "Tim", icon: Users },
  { key: "clients", label: "Klien", icon: Handshake },
];

// Nama kategori (endpoint) untuk judul modal edit.
const EDIT_LABEL: Record<string, string> = {
  commissions: "Commission",
  marketplaces: "Marketplace",
  premades: "Premade",
  exhibitions: "Exhibition",
  team: "Tim",
  clients: "Klien",
};

// Tombol Simpan ada di footer modal, di luar <form>, jadi dihubungkan lewat id.
const EDIT_FORM_ID = "cms-edit-form";

// Input file bergaya portal (tombol "Choose file" berbentuk pill brand).
const FILE_INPUT =
  "block w-full text-sm text-ink-muted file:mr-3 file:cursor-pointer file:rounded-full file:border-0 " +
  "file:bg-brand-600/10 file:px-4 file:py-2 file:text-sm file:font-bold file:text-brand-700 " +
  "file:transition hover:file:bg-brand-600/15";

export default function AdminLandingCMS() {
  const router = useRouter();
  const [adminName, setAdminName] = useState("Admin");

  const [activeTab, setActiveTab] = useState("commission");
  const [loading, setLoading] = useState(true);
  const [pesan, setPesan] = useState({ type: "", text: "" });
  const [isUploading, setIsUploading] = useState(false);

  const [editingItem, setEditingItem] = useState<any>(null);
  const [editCategory, setEditCategory] = useState<string | null>(null);

  // Pengganti window.confirm (Modal); {confirmDialog} dirender di akhir halaman.
  const [askConfirm, confirmDialog] = useConfirmDialog();

  // --- STATE UNTUK SEMUA TABEL ---
  const [commissions, setCommissions] = useState<any[]>([]);
  const [marketplaces, setMarketplaces] = useState<any[]>([]);
  const [premades, setPremades] = useState<any[]>([]);
  const [exhibitions, setExhibitions] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);

  // --- STATE UNTUK FORM INPUT BARU ---
  const currentYear = new Date().getFullYear().toString();
  const [newCommission, setNewCommission] = useState({
    title: "",
    description: "",
    thumbnail_url: "",
    gallery_urls: "",
    link: "",
    year: currentYear,
  });
  const [newMarketplace, setNewMarketplace] = useState({
    title: "",
    content_type: "",
    image_url: "",
    price_minecoin: 0,
    link: "",
  });
  const [newPremade, setNewPremade] = useState({
    title: "",
    category: "Worlds",
    description: "",
    image_url: "",
    price_usd: 0.0,
    link: "",
  });
  const [newExhibition, setNewExhibition] = useState({ image_url: "", link: "" });
  const [newClient, setNewClient] = useState({ img: "", link: "" });
  const [newTeam, setNewTeam] = useState({
    name: "",
    role: "",
    image_url: "",
    bio: "",
    link_x: "",
    link_linkedin: "",
    link_website: "",
    link_instagram: "",
  });

  // ==========================================================
  // SISTEM KEAMANAN & AUTO-LOGOUT
  // ==========================================================
  const getToken = () => localStorage.getItem("token");

  const handleLogout = (reason: string) => {
    alert(reason);
    localStorage.clear();
    router.push("/login");
  };

  // 1. Cek Validitas Token Awal & Hitung Mundur Kedaluwarsa JWT
  useEffect(() => {
    const token = getToken();
    if (!token || localStorage.getItem("role") !== "Admin") {
      router.push("/login");
      return;
    }

    setAdminName(localStorage.getItem("name") || "Web Admin");
    fetchAllCMSData();

    try {
      // Decode JWT Payload (bagian ke-2 dari struktur token)
      const payloadBase64 = token.split(".")[1];
      const payload = JSON.parse(atob(payloadBase64));

      const expTime = payload.exp * 1000; // Konversi ke millisecond
      const timeRemaining = expTime - Date.now();

      if (timeRemaining <= 0) {
        handleLogout("Sesi token telah kedaluwarsa. Silakan login kembali.");
      } else {
        // Pasang timer rahasia yang akan menendang user tepat saat token mati
        const expiryTimer = setTimeout(() => {
          handleLogout("Waktu login Anda telah habis. Silakan login kembali.");
        }, timeRemaining);
        return () => clearTimeout(expiryTimer);
      }
    } catch (error) {
      console.error("Token format tidak valid.");
      handleLogout("Terjadi kesalahan pada sesi Anda.");
    }
  }, [router]);

  // 2. Idle Timeout (AFK 30 Menit = Auto Logout)
  useEffect(() => {
    let idleTimer: NodeJS.Timeout;
    const idleTimeLimit = 30 * 60 * 1000; // 30 Menit

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        handleLogout("Anda dikeluarkan karena tidak ada aktivitas (Idle 30 Menit).");
      }, idleTimeLimit);
    };

    // Dengarkan aktivitas fisik user
    const events = ["mousemove", "keydown", "scroll", "click"];
    events.forEach((event) => window.addEventListener(event, resetIdleTimer));

    resetIdleTimer(); // Mulai timer pertama kali

    return () => {
      clearTimeout(idleTimer);
      events.forEach((event) => window.removeEventListener(event, resetIdleTimer));
    };
  }, []);

  // 3. API 401 Interceptor (Pencegat Ditolak Server)
  const checkAPIUnauthorized = (res: Response) => {
    if (res.status === 401) {
      handleLogout("Sesi Anda ditolak oleh server. Silakan login kembali.");
      return true; // Berarti unauthorized
    }
    return false;
  };
  // ==========================================================

  const fetchAllCMSData = async () => {
    try {
      setLoading(true);
      const res = await Promise.all([
        fetch("https://api.squarecloudsmc.com/cms/commissions"),
        fetch("https://api.squarecloudsmc.com/cms/marketplaces"),
        fetch("https://api.squarecloudsmc.com/cms/premades"),
        fetch("https://api.squarecloudsmc.com/cms/exhibitions"),
        fetch("https://api.squarecloudsmc.com/cms/team"),
        fetch("https://api.squarecloudsmc.com/cms/clients"),
      ]);
      const data = await Promise.all(res.map((r) => r.json()));

      if (data[0].data) setCommissions(data[0].data);
      if (data[1].data) setMarketplaces(data[1].data);
      if (data[2].data) setPremades(data[2].data);
      if (data[3].data) setExhibitions(data[3].data);
      if (data[4].data) setTeamMembers(data[4].data);
      if (data[5].data) setClients(data[5].data);
    } catch (error) {
      setPesan({ type: "error", text: "Gagal terhubung ke server Backend." });
    } finally {
      setLoading(false);
    }
  };

  // --- FUNGSI UPLOAD GAMBAR UTAMA (AUTO-WEBP) ---
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onSuccess: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setPesan({ type: "info", text: "Mengunggah & Mengkonversi ke WebP..." });
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch("https://api.squarecloudsmc.com/upload-image/", {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      if (checkAPIUnauthorized(res)) return; // Cek Auto-Logout

      const data = await res.json();
      if (res.ok) {
        onSuccess(data.url);
        setPesan({ type: "success", text: "Gambar berhasil diunggah!" });
      } else setPesan({ type: "error", text: "Gagal upload." });
    } catch (err) {
      setPesan({ type: "error", text: "Kesalahan jaringan saat upload." });
    } finally {
      setIsUploading(false);
    }
  };

  // --- FUNGSI UPLOAD GAMBAR GALERI MULTIPLE (KHUSUS COMMISSION) ---
  const handleGalleryUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isEditMode: boolean = false
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setPesan({ type: "info", text: `Mengunggah ${files.length} gambar ke galeri...` });
    try {
      let currentUrls = [];
      if (isEditMode) {
        currentUrls = editingItem.gallery_urls
          ? editingItem.gallery_urls.split(",").filter(Boolean)
          : [];
      } else {
        currentUrls = newCommission.gallery_urls
          ? newCommission.gallery_urls.split(",").filter(Boolean)
          : [];
      }

      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append("file", files[i]);
        const res = await fetch("https://api.squarecloudsmc.com/upload-image/", {
          method: "POST",
          headers: { Authorization: `Bearer ${getToken()}` },
          body: formData,
        });
        if (checkAPIUnauthorized(res)) return;
        const data = await res.json();
        if (res.ok) {
          currentUrls.push(data.url);
        } else {
          throw new Error("Gagal mengunggah salah satu gambar.");
        }
      }

      if (isEditMode) {
        setEditingItem({ ...editingItem, gallery_urls: currentUrls.join(",") });
      } else {
        setNewCommission({ ...newCommission, gallery_urls: currentUrls.join(",") });
      }
      setPesan({ type: "success", text: "Semua gambar galeri berhasil ditambahkan!" });
    } catch (err) {
      setPesan({ type: "error", text: "Gagal upload beberapa gambar galeri." });
    } finally {
      setIsUploading(false);
    }
  };

  const removeGalleryUrl = (urlToRemove: string, isEditMode: boolean = false) => {
    if (isEditMode) {
      const urls = editingItem.gallery_urls.split(",").filter((u: string) => u !== urlToRemove);
      setEditingItem({ ...editingItem, gallery_urls: urls.join(",") });
    } else {
      const urls = newCommission.gallery_urls.split(",").filter((u: string) => u !== urlToRemove);
      setNewCommission({ ...newCommission, gallery_urls: urls.join(",") });
    }
  };

  // --- FUNGSI CRUD BERSAMA ---
  const handleAddItem = async (
    e: React.FormEvent,
    endpoint: string,
    payload: any,
    resetState: Function,
    emptyState: any
  ) => {
    e.preventDefault();
    const res = await fetch(`https://api.squarecloudsmc.com/cms/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(payload),
    });
    if (checkAPIUnauthorized(res)) return; // Cek Auto-Logout

    if (res.ok) {
      setPesan({ type: "success", text: "Data berhasil ditambahkan!" });
      resetState(emptyState);
      fetchAllCMSData();
    } else {
      setPesan({ type: "error", text: "Gagal menambahkan data!" });
    }
  };

  const handleDeleteItem = async (endpoint: string, id: number) => {
    if (
      !(await askConfirm({
        title: "Hapus data?",
        message: "Data ini dihapus secara permanen dan tidak bisa dikembalikan.",
        confirmLabel: "Hapus",
        danger: true,
      }))
    )
      return;
    const res = await fetch(`https://api.squarecloudsmc.com/cms/${endpoint}/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (checkAPIUnauthorized(res)) return; // Cek Auto-Logout

    if (res.ok) {
      setPesan({ type: "success", text: "Data berhasil dihapus!" });
      fetchAllCMSData();
    }
  };

  const handleUpdateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editCategory) return;
    const res = await fetch(
      `https://api.squarecloudsmc.com/cms/${editCategory}/${editingItem.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(editingItem),
      }
    );
    if (checkAPIUnauthorized(res)) return; // Cek Auto-Logout

    if (res.ok) {
      setPesan({ type: "success", text: "Data berhasil diperbarui!" });
      setEditingItem(null);
      setEditCategory(null);
      fetchAllCMSData();
    } else {
      setPesan({ type: "error", text: "Gagal memperbarui data!" });
    }
  };

  const closeEditModal = () => {
    setEditingItem(null);
    setEditCategory(null);
  };

  return (
    <PortalShell
      caption="Website CMS"
      items={NAV_ITEMS}
      active={activeTab}
      onSelect={(tab) => {
        setActiveTab(tab);
        setPesan({ type: "", text: "" });
      }}
      accountName={adminName}
      accountRole="Admin"
      onLogout={() => handleLogout("Terima kasih telah menggunakan sistem.")}
      footerActions={
        <Button variant="ghost" block icon={LayoutDashboard} onClick={() => router.push("/admin")}>
          Portal Admin
        </Button>
      }
    >
      {loading ? (
        <LoadingRegion label="Memuat data CMS">
          <div className="max-w-6xl space-y-6">
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
            <SkeletonTable rows={3} />
            <SkeletonTable rows={5} />
          </div>
        </LoadingRegion>
      ) : (
        <div className="space-y-6">
          {pesan.text && (
            <Alert
              tone={alertTone(pesan.type)}
              className={pesan.type === "info" ? "animate-pulse" : ""}
            >
              {pesan.text}
            </Alert>
          )}

          {/* 1. TAB COMMISSION */}
          {activeTab === "commission" && (
            <div className="max-w-6xl space-y-6">
              <PageHeader
                title="Proyek Commission"
                description="Bento Box display dengan fitur carousel multi-gambar dan Auto-Curator."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "commissions", newCommission, setNewCommission, {
                      title: "",
                      description: "",
                      thumbnail_url: "",
                      gallery_urls: "",
                      link: "",
                      year: currentYear,
                    })
                  }
                  className="space-y-5 p-5 md:p-6"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Field label="Judul project (opsional)">
                      <Input
                        type="text"
                        value={newCommission.title}
                        onChange={(e) =>
                          setNewCommission({ ...newCommission, title: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Tahun (penentu chapter) *">
                      <Input
                        type="text"
                        required
                        value={newCommission.year}
                        onChange={(e) =>
                          setNewCommission({ ...newCommission, year: e.target.value })
                        }
                        placeholder="2024"
                      />
                    </Field>
                    <Field label="Direct link (opsional)">
                      <Input
                        type="text"
                        value={newCommission.link}
                        onChange={(e) =>
                          setNewCommission({ ...newCommission, link: e.target.value })
                        }
                        placeholder="https://..."
                      />
                    </Field>
                  </div>

                  <Field label="Deskripsi (opsional)">
                    <Textarea
                      rows={2}
                      value={newCommission.description}
                      onChange={(e) =>
                        setNewCommission({ ...newCommission, description: e.target.value })
                      }
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-surface-muted p-4">
                      <Field label="Thumbnail utama *">
                        <input
                          type="file"
                          accept="image/*"
                          required={!newCommission.thumbnail_url}
                          onChange={(e) =>
                            handleFileUpload(e, (url) =>
                              setNewCommission({ ...newCommission, thumbnail_url: url })
                            )
                          }
                          className={FILE_INPUT}
                        />
                      </Field>
                      {newCommission.thumbnail_url && (
                        <img
                          src={newCommission.thumbnail_url}
                          className="mt-3 h-16 max-w-full rounded-lg border border-border object-cover"
                        />
                      )}
                    </div>

                    <div className="rounded-2xl border border-brand-600/20 bg-brand-600/5 p-4">
                      <Field label="Tambah gambar galeri (carousel)">
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleGalleryUpload(e, false)}
                          className={FILE_INPUT}
                        />
                      </Field>
                      <div className="mt-1 flex gap-3 overflow-x-auto pb-2 pr-2 pt-2">
                        {newCommission.gallery_urls &&
                          newCommission.gallery_urls
                            .split(",")
                            .filter(Boolean)
                            .map((url, i) => (
                              <div key={i} className="group relative shrink-0">
                                <img
                                  src={url}
                                  className="h-14 w-14 rounded-lg border border-border object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeGalleryUrl(url, false)}
                                  aria-label="Hapus gambar dari galeri"
                                  className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-danger text-white group-hover:flex"
                                >
                                  <X size={12} aria-hidden="true" />
                                </button>
                              </div>
                            ))}
                      </div>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    icon={Plus}
                    disabled={isUploading}
                    className="w-full sm:w-auto"
                  >
                    Tambah commission
                  </Button>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Thumbnail</TH>
                      <TH>Info project</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {commissions.length === 0 ? (
                      <TableEmpty colSpan={3}>Belum ada commission.</TableEmpty>
                    ) : (
                      commissions.map((c) => (
                        <TR key={c.id}>
                          <TD>
                            <img
                              src={c.thumbnail_url}
                              className="h-14 w-20 rounded-lg border border-border object-cover"
                            />
                          </TD>
                          <TD>
                            <div className="flex flex-wrap items-center gap-2 font-bold text-ink">
                              {c.title || (
                                <span className="font-normal italic text-ink-muted">
                                  Tanpa judul
                                </span>
                              )}
                              {c.year && (
                                <Badge tone="brand" caps={false}>
                                  {c.year}
                                </Badge>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-ink-muted">
                              {c.gallery_urls?.split(",").filter(Boolean).length || 0} gambar galeri
                            </div>
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(c);
                                  setEditCategory("commissions");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("commissions", c.id)}
                              >
                                Hapus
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

          {/* 2. TAB MARKETPLACE */}
          {activeTab === "marketplaces" && (
            <div className="max-w-6xl space-y-6">
              <PageHeader
                title="Katalog Marketplace"
                description="Katalog item official dengan harga Minecoin."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "marketplaces", newMarketplace, setNewMarketplace, {
                      title: "",
                      content_type: "",
                      image_url: "",
                      price_minecoin: 0,
                      link: "",
                    })
                  }
                  className="space-y-5 p-5 md:p-6"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nama item *">
                      <Input
                        type="text"
                        required
                        value={newMarketplace.title}
                        onChange={(e) =>
                          setNewMarketplace({ ...newMarketplace, title: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Harga (Minecoin) *">
                      <Input
                        type="number"
                        required
                        value={newMarketplace.price_minecoin}
                        onChange={(e) =>
                          setNewMarketplace({
                            ...newMarketplace,
                            price_minecoin: parseInt(e.target.value),
                          })
                        }
                      />
                    </Field>
                    <Field
                      label="Content type (contoh: Skin Pack, Survival Spawn) *"
                      className="md:col-span-2"
                    >
                      <Input
                        type="text"
                        required
                        value={newMarketplace.content_type}
                        onChange={(e) =>
                          setNewMarketplace({ ...newMarketplace, content_type: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Upload banner item *">
                      <input
                        type="file"
                        accept="image/*"
                        required={!newMarketplace.image_url}
                        onChange={(e) =>
                          handleFileUpload(e, (url) =>
                            setNewMarketplace({ ...newMarketplace, image_url: url })
                          )
                        }
                        className={FILE_INPUT}
                      />
                    </Field>
                    <Field label="Link eksternal Minecraft (opsional)">
                      <Input
                        type="text"
                        value={newMarketplace.link}
                        onChange={(e) =>
                          setNewMarketplace({ ...newMarketplace, link: e.target.value })
                        }
                        placeholder="minecraft://..."
                      />
                    </Field>
                  </div>

                  <Button
                    type="submit"
                    icon={Plus}
                    disabled={isUploading}
                    className="w-full sm:w-auto"
                  >
                    Tambah item marketplace
                  </Button>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Banner</TH>
                      <TH>Item & info</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {marketplaces.length === 0 ? (
                      <TableEmpty colSpan={3}>Belum ada item marketplace.</TableEmpty>
                    ) : (
                      marketplaces.map((m) => (
                        <TR key={m.id}>
                          <TD>
                            <img
                              src={m.image_url}
                              className="h-14 w-20 rounded-lg border border-border object-cover"
                            />
                          </TD>
                          <TD>
                            <div className="font-bold text-ink">{m.title}</div>
                            <div className="mt-1 text-xs text-ink-muted">
                              {m.content_type} •{" "}
                              <span className="font-bold text-brand-700">
                                {m.price_minecoin} Minecoin
                              </span>
                            </div>
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(m);
                                  setEditCategory("marketplaces");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("marketplaces", m.id)}
                              >
                                Hapus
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

          {/* 3. TAB PREMADE */}
          {activeTab === "premades" && (
            <div className="max-w-6xl space-y-6">
              <PageHeader
                title="Etalase Aset Premade"
                description="Showcase asset premium dengan fitur filter kategori Aardvark style."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "premades", newPremade, setNewPremade, {
                      title: "",
                      category: "Worlds",
                      description: "",
                      image_url: "",
                      price_usd: 0.0,
                      link: "",
                    })
                  }
                  className="space-y-5 p-5 md:p-6"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field label="Nama aset *">
                      <Input
                        type="text"
                        required
                        value={newPremade.title}
                        onChange={(e) => setNewPremade({ ...newPremade, title: e.target.value })}
                      />
                    </Field>

                    <Field label="Kategori filter *">
                      <Select
                        required
                        value={newPremade.category}
                        onChange={(e) => setNewPremade({ ...newPremade, category: e.target.value })}
                      >
                        <option value="Worlds">Worlds / Maps</option>
                        <option value="Hubs">Hubs & Lobbies</option>
                        <option value="Arenas">Arenas</option>
                        <option value="Organics">Organics / Models</option>
                        <option value="Setups">Server Setups</option>
                      </Select>
                    </Field>

                    <Field label="Deskripsi pendek *" className="md:col-span-2">
                      <Textarea
                        required
                        rows={2}
                        value={newPremade.description}
                        onChange={(e) =>
                          setNewPremade({ ...newPremade, description: e.target.value })
                        }
                      />
                    </Field>

                    <Field label="Harga ($ USD) *">
                      <Input
                        type="number"
                        step="0.01"
                        required
                        value={newPremade.price_usd}
                        onChange={(e) =>
                          setNewPremade({ ...newPremade, price_usd: parseFloat(e.target.value) })
                        }
                      />
                    </Field>

                    <Field label="Upload gambar aset *">
                      <input
                        type="file"
                        accept="image/*"
                        required={!newPremade.image_url}
                        onChange={(e) =>
                          handleFileUpload(e, (url) =>
                            setNewPremade({ ...newPremade, image_url: url })
                          )
                        }
                        className={FILE_INPUT}
                      />
                    </Field>

                    <Field label="Direct link (beli/download)" className="md:col-span-2">
                      <Input
                        type="text"
                        value={newPremade.link}
                        onChange={(e) => setNewPremade({ ...newPremade, link: e.target.value })}
                        placeholder="https://..."
                      />
                    </Field>
                  </div>

                  <Button
                    type="submit"
                    icon={Plus}
                    disabled={isUploading}
                    className="w-full sm:w-auto"
                  >
                    Tambah aset premade
                  </Button>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Gambar</TH>
                      <TH>Info aset</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {premades.length === 0 ? (
                      <TableEmpty colSpan={3}>Belum ada aset premade.</TableEmpty>
                    ) : (
                      premades.map((p) => (
                        <TR key={p.id}>
                          <TD>
                            <img
                              src={p.image_url}
                              className="h-14 w-20 rounded-lg border border-border object-cover"
                            />
                          </TD>
                          <TD>
                            <div className="font-bold text-ink">{p.title}</div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              <Badge tone="brand">{p.category || "Worlds"}</Badge>
                              <span className="font-bold text-ink">${p.price_usd}</span>
                            </div>
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(p);
                                  setEditCategory("premades");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("premades", p.id)}
                              >
                                Hapus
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

          {/* 4. TAB EXHIBITION */}
          {activeTab === "exhibitions" && (
            <div className="max-w-5xl space-y-6">
              <PageHeader
                title="Galeri Exhibition (Marquee)"
                description="Gambar yang berjalan di marquee Exhibition, opsional dengan link redirect."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "exhibitions", newExhibition, setNewExhibition, {
                      image_url: "",
                      link: "",
                    })
                  }
                  className="flex flex-col gap-4 p-5 md:flex-row md:items-end md:p-6"
                >
                  <Field label="Upload gambar" className="md:flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      required={!newExhibition.image_url}
                      onChange={(e) =>
                        handleFileUpload(e, (url) =>
                          setNewExhibition({ ...newExhibition, image_url: url })
                        )
                      }
                      className={FILE_INPUT}
                    />
                  </Field>
                  <Field label="Link redirect" className="md:flex-1">
                    <Input
                      type="text"
                      value={newExhibition.link}
                      onChange={(e) => setNewExhibition({ ...newExhibition, link: e.target.value })}
                    />
                  </Field>
                  <Button type="submit" icon={Plus} disabled={isUploading}>
                    Tambah marquee
                  </Button>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Gambar</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {exhibitions.length === 0 ? (
                      <TableEmpty colSpan={2}>Belum ada gambar exhibition.</TableEmpty>
                    ) : (
                      exhibitions.map((exh) => (
                        <TR key={exh.id}>
                          <TD>
                            <img
                              src={exh.image_url}
                              className="h-14 w-24 rounded-lg border border-border object-cover"
                            />
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(exh);
                                  setEditCategory("exhibitions");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("exhibitions", exh.id)}
                              >
                                Hapus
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

          {/* 5. TAB TEAM */}
          {activeTab === "team" && (
            <div className="max-w-5xl space-y-6">
              <PageHeader
                title="Anggota Tim"
                description="Profil tim yang tampil di website, lengkap dengan link media sosial."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "team", newTeam, setNewTeam, {
                      name: "",
                      role: "",
                      image_url: "",
                      bio: "",
                      link_x: "",
                      link_linkedin: "",
                      link_website: "",
                      link_instagram: "",
                    })
                  }
                  className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 md:p-6"
                >
                  <Field label="Nama lengkap">
                    <Input
                      type="text"
                      required
                      value={newTeam.name}
                      onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                    />
                  </Field>
                  <Field label="Jabatan">
                    <Input
                      type="text"
                      required
                      value={newTeam.role}
                      onChange={(e) => setNewTeam({ ...newTeam, role: e.target.value })}
                    />
                  </Field>
                  <Field label="Bio deskripsi" className="md:col-span-2">
                    <Textarea
                      rows={2}
                      value={newTeam.bio}
                      onChange={(e) => setNewTeam({ ...newTeam, bio: e.target.value })}
                      className="resize-none"
                    />
                  </Field>
                  <Field label="Upload foto profil" className="md:col-span-2">
                    <input
                      type="file"
                      accept="image/*"
                      required={!newTeam.image_url}
                      onChange={(e) =>
                        handleFileUpload(e, (url) => setNewTeam({ ...newTeam, image_url: url }))
                      }
                      className={FILE_INPUT}
                    />
                  </Field>
                  <Field label="Link website">
                    <Input
                      type="text"
                      value={newTeam.link_website}
                      onChange={(e) => setNewTeam({ ...newTeam, link_website: e.target.value })}
                    />
                  </Field>
                  <Field label="Link Twitter (X)">
                    <Input
                      type="text"
                      value={newTeam.link_x}
                      onChange={(e) => setNewTeam({ ...newTeam, link_x: e.target.value })}
                    />
                  </Field>
                  <Field label="Link LinkedIn">
                    <Input
                      type="text"
                      value={newTeam.link_linkedin}
                      onChange={(e) => setNewTeam({ ...newTeam, link_linkedin: e.target.value })}
                    />
                  </Field>
                  <Field label="Link Instagram">
                    <Input
                      type="text"
                      value={newTeam.link_instagram}
                      onChange={(e) => setNewTeam({ ...newTeam, link_instagram: e.target.value })}
                    />
                  </Field>
                  <div className="pt-1 md:col-span-2">
                    <Button
                      type="submit"
                      icon={Plus}
                      disabled={isUploading}
                      className="w-full sm:w-auto"
                    >
                      Tambah anggota tim
                    </Button>
                  </div>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Profil</TH>
                      <TH>Nama</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {teamMembers.length === 0 ? (
                      <TableEmpty colSpan={3}>Belum ada anggota tim.</TableEmpty>
                    ) : (
                      teamMembers.map((member) => (
                        <TR key={member.id}>
                          <TD>
                            <img
                              src={member.image_url}
                              className="h-10 w-10 rounded-full border border-border object-cover"
                            />
                          </TD>
                          <TD className="font-bold text-ink">
                            {member.name}
                            <span className="block text-xs font-normal text-ink-muted">
                              {member.role}
                            </span>
                          </TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(member);
                                  setEditCategory("team");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("team", member.id)}
                              >
                                Hapus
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

          {/* 6. TAB CLIENTS */}
          {activeTab === "clients" && (
            <div className="max-w-4xl space-y-6">
              <PageHeader
                title="Klien Global (Marquee)"
                description="Logo klien yang berjalan di marquee, opsional dengan link ke website klien."
              />

              <Card>
                <form
                  onSubmit={(e) =>
                    handleAddItem(e, "clients", newClient, setNewClient, { img: "", link: "" })
                  }
                  className="space-y-5 p-5 md:p-6"
                >
                  <div className="rounded-2xl border border-border bg-surface-muted p-4">
                    <Field label="Upload logo klien *">
                      <input
                        type="file"
                        accept="image/*"
                        required={!newClient.img}
                        onChange={(e) =>
                          handleFileUpload(e, (url) => setNewClient({ ...newClient, img: url }))
                        }
                        className={FILE_INPUT}
                      />
                    </Field>
                    {newClient.img && (
                      <img
                        src={newClient.img}
                        className="mt-3 h-14 max-w-full rounded-lg border border-border bg-surface object-contain p-2"
                      />
                    )}
                  </div>
                  <Field label="Link website klien (opsional)">
                    <Input
                      type="text"
                      value={newClient.link}
                      onChange={(e) => setNewClient({ ...newClient, link: e.target.value })}
                      placeholder="https://..."
                    />
                  </Field>
                  <Button
                    type="submit"
                    icon={Plus}
                    disabled={isUploading}
                    className="w-full sm:w-auto"
                  >
                    Tambah klien
                  </Button>
                </form>
              </Card>

              <Card>
                <Table>
                  <THead>
                    <tr>
                      <TH>Logo</TH>
                      <TH>Link tujuan</TH>
                      <TH align="center">Aksi</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {clients.length === 0 ? (
                      <TableEmpty colSpan={3}>Belum ada klien.</TableEmpty>
                    ) : (
                      clients.map((c) => (
                        <TR key={c.id}>
                          <TD>
                            <img src={c.img} className="h-10 w-auto max-w-32 object-contain" />
                          </TD>
                          <TD className="max-w-xs truncate text-brand-600">{c.link || "-"}</TD>
                          <TD align="center">
                            <div className="flex justify-center gap-2">
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingItem(c);
                                  setEditCategory("clients");
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => handleDeleteItem("clients", c.id)}
                              >
                                Hapus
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
        </div>
      )}

      {/* ==============================================
          MODAL EDIT DATA BERSAMA
      ============================================== */}
      {editingItem && (
        <Modal
          title={`Edit data ${EDIT_LABEL[editCategory ?? ""] ?? editCategory ?? ""}`}
          onClose={closeEditModal}
          width="max-w-2xl"
          footer={
            <div className="flex gap-3">
              <Button
                type="submit"
                form={EDIT_FORM_ID}
                icon={Save}
                disabled={isUploading}
                className="flex-1"
              >
                Simpan perubahan
              </Button>
              <Button variant="secondary" onClick={closeEditModal}>
                Batal
              </Button>
            </div>
          }
        >
          <form id={EDIT_FORM_ID} onSubmit={handleUpdateItem} className="space-y-5">
            <div className="rounded-2xl border border-border bg-surface-muted p-4">
              <Field label="Ganti gambar/thumbnail utama">
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    handleFileUpload(e, (url) =>
                      setEditingItem({ ...editingItem, image_url: url, thumbnail_url: url })
                    )
                  }
                  className={FILE_INPUT}
                />
              </Field>
              {(editingItem.image_url || editingItem.thumbnail_url) && (
                <img
                  src={editingItem.image_url || editingItem.thumbnail_url}
                  className="mt-3 h-16 max-w-full rounded-lg border border-border object-cover"
                />
              )}
            </div>

            {editCategory === "commissions" && (
              <div className="rounded-2xl border border-brand-600/20 bg-brand-600/5 p-4">
                <Field label="Tambah gambar galeri (carousel)">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handleGalleryUpload(e, true)}
                    className={FILE_INPUT}
                  />
                </Field>
                <div className="mt-1 flex gap-3 overflow-x-auto pb-2 pr-2 pt-2">
                  {editingItem.gallery_urls &&
                    editingItem.gallery_urls
                      .split(",")
                      .filter(Boolean)
                      .map((url: string, i: number) => (
                        <div key={i} className="group relative shrink-0">
                          <img
                            src={url}
                            className="h-14 w-14 rounded-lg border border-border object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryUrl(url, true)}
                            aria-label="Hapus gambar dari galeri"
                            className="absolute -right-2 -top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-danger text-white group-hover:flex"
                          >
                            <X size={12} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                </div>
              </div>
            )}

            {/* INPUT TEKS & TAHUN/KATEGORI */}
            {(editCategory === "commissions" ||
              editCategory === "marketplaces" ||
              editCategory === "premades") && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Judul project/item">
                  <Input
                    type="text"
                    value={editingItem.title || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
                  />
                </Field>

                {editCategory === "commissions" && (
                  <Field label="Tahun project">
                    <Input
                      type="text"
                      value={editingItem.year || ""}
                      onChange={(e) => setEditingItem({ ...editingItem, year: e.target.value })}
                    />
                  </Field>
                )}

                {editCategory === "premades" && (
                  <Field label="Kategori filter">
                    <Select
                      value={editingItem.category || "Worlds"}
                      onChange={(e) => setEditingItem({ ...editingItem, category: e.target.value })}
                    >
                      <option value="Worlds">Worlds / Maps</option>
                      <option value="Hubs">Hubs & Lobbies</option>
                      <option value="Arenas">Arenas</option>
                      <option value="Organics">Organics / Models</option>
                      <option value="Setups">Server Setups</option>
                    </Select>
                  </Field>
                )}
              </div>
            )}

            {(editCategory === "commissions" || editCategory === "premades") && (
              <Field label="Deskripsi">
                <Textarea
                  rows={3}
                  value={editingItem.description || ""}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="resize-none"
                />
              </Field>
            )}

            {editCategory === "marketplaces" && (
              <>
                <Field label="Content type (Skin Pack, World, dll)">
                  <Input
                    type="text"
                    value={editingItem.content_type || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, content_type: e.target.value })
                    }
                  />
                </Field>
                <Field label="Harga (Minecoin)">
                  <Input
                    type="number"
                    value={editingItem.price_minecoin || 0}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, price_minecoin: parseInt(e.target.value) })
                    }
                  />
                </Field>
              </>
            )}

            {editCategory === "premades" && (
              <Field label="Harga ($ USD)">
                <Input
                  type="number"
                  step="0.01"
                  value={editingItem.price_usd || 0}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, price_usd: parseFloat(e.target.value) })
                  }
                />
              </Field>
            )}

            {editCategory === "team" && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Nama">
                  <Input
                    type="text"
                    value={editingItem.name || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  />
                </Field>
                <Field label="Jabatan">
                  <Input
                    type="text"
                    value={editingItem.role || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, role: e.target.value })}
                  />
                </Field>
                <Field label="Bio" className="md:col-span-2">
                  <Textarea
                    rows={2}
                    value={editingItem.bio || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, bio: e.target.value })}
                    className="resize-none"
                  />
                </Field>
                <Field label="Link web">
                  <Input
                    type="text"
                    value={editingItem.link_website || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, link_website: e.target.value })
                    }
                  />
                </Field>
                <Field label="Link Twitter">
                  <Input
                    type="text"
                    value={editingItem.link_x || ""}
                    onChange={(e) => setEditingItem({ ...editingItem, link_x: e.target.value })}
                  />
                </Field>
                <Field label="Link LinkedIn">
                  <Input
                    type="text"
                    value={editingItem.link_linkedin || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, link_linkedin: e.target.value })
                    }
                  />
                </Field>
                <Field label="Link Instagram">
                  <Input
                    type="text"
                    value={editingItem.link_instagram || ""}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, link_instagram: e.target.value })
                    }
                  />
                </Field>
              </div>
            )}

            {editCategory === "clients" && (
              <Field label="Nama perusahaan">
                <Input
                  type="text"
                  value={editingItem.name || ""}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                />
              </Field>
            )}

            {(editCategory === "commissions" ||
              editCategory === "marketplaces" ||
              editCategory === "premades" ||
              editCategory === "exhibitions") && (
              <Field label="Link tujuan / redirect">
                <Input
                  type="text"
                  value={editingItem.link || ""}
                  onChange={(e) => setEditingItem({ ...editingItem, link: e.target.value })}
                />
              </Field>
            )}
          </form>
        </Modal>
      )}

      {confirmDialog}
    </PortalShell>
  );
}
