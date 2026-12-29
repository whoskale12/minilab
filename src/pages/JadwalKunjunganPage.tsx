import { useCallback, useEffect, useMemo, useState, type FC, type FormEvent } from "react";
import { Calendar, Clock, MapPin, Pencil, Plus, Search, Trash2, User } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncStates";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { listUsersByRoles } from "../lib/anggota";
import { formatShortDate, formatTimeShort, todayIsoDate } from "../lib/format";
import {
  createJadwal,
  deleteJadwal,
  listJadwal,
  updateJadwal,
} from "../lib/jadwal";
import type { JadwalKunjungan, UserSummary } from "../types";

const JadwalKunjunganPage: FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = user?.role === "admin" || user?.role === "petugas";
  const isAdmin = user?.role === "admin";

  const [items, setItems] = useState<JadwalKunjungan[]>([]);
  const [petugasList, setPetugasList] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<JadwalKunjungan | null>(null);
  const [namaKegiatan, setNamaKegiatan] = useState("");
  const [ruangLab, setRuangLab] = useState("");
  const [tanggal, setTanggal] = useState(todayIsoDate());
  const [waktuMulai, setWaktuMulai] = useState("08:00");
  const [waktuSelesai, setWaktuSelesai] = useState("10:00");
  const [petugasId, setPetugasId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deletingTarget, setDeletingTarget] = useState<JadwalKunjungan | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [jadwalRows, petugasRows] = await Promise.all([
        listJadwal(),
        isAdmin ? listUsersByRoles(["petugas", "admin"]) : Promise.resolve([]),
      ]);
      setItems(jadwalRows);
      setPetugasList(petugasRows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat jadwal kunjungan.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter(
      (item) =>
        item.nama_kegiatan.toLowerCase().includes(query) ||
        item.ruang_lab.toLowerCase().includes(query) ||
        (item.petugas_nama ?? "").toLowerCase().includes(query),
    );
  }, [items, search]);

  const openCreateModal = () => {
    setEditing(null);
    setNamaKegiatan("");
    setRuangLab("");
    setTanggal(todayIsoDate());
    setWaktuMulai("08:00");
    setWaktuSelesai("10:00");
    setPetugasId(user?.id ?? "");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (item: JadwalKunjungan) => {
    setEditing(item);
    setNamaKegiatan(item.nama_kegiatan);
    setRuangLab(item.ruang_lab);
    setTanggal(item.tanggal.slice(0, 10));
    setWaktuMulai(formatTimeShort(item.waktu_mulai));
    setWaktuSelesai(formatTimeShort(item.waktu_selesai));
    setPetugasId(item.petugas_id);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!namaKegiatan.trim() || !ruangLab.trim() || !tanggal) {
      setFormError("Nama kegiatan, ruang lab, dan tanggal wajib diisi.");
      return;
    }
    if (!waktuMulai || !waktuSelesai) {
      setFormError("Waktu mulai dan waktu selesai wajib diisi.");
      return;
    }
    if (waktuSelesai <= waktuMulai) {
      setFormError("Waktu selesai harus lebih besar dari waktu mulai.");
      return;
    }
    const targetPetugasId = petugasId || user?.id || "";
    if (!targetPetugasId) {
      setFormError("Petugas penanggung jawab wajib dipilih.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nama_kegiatan: namaKegiatan,
        ruang_lab: ruangLab,
        tanggal,
        waktu_mulai: waktuMulai,
        waktu_selesai: waktuSelesai,
        petugas_id: targetPetugasId,
      };
      if (editing) {
        await updateJadwal(editing.id, payload);
        showToast("Jadwal kunjungan berhasil diperbarui.", "success");
      } else {
        await createJadwal(payload);
        showToast("Jadwal kunjungan baru berhasil dibuat.", "success");
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await deleteJadwal(deletingTarget.id);
      showToast("Jadwal kunjungan berhasil dihapus.", "success");
      setDeletingTarget(null);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus jadwal.",
        "error",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          {canManage
            ? "Kelola jadwal praktikum dan pemakaian ruang laboratorium."
            : "Lihat jadwal praktikum dan penggunaan ruang laboratorium."}
        </p>
        {canManage && (
          <Button onClick={openCreateModal} className="shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Jadwal
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-surface p-4">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kegiatan, ruang lab, atau petugas..."
            aria-label="Cari jadwal kunjungan"
            className="min-h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Memuat jadwal kunjungan..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={
            items.length === 0
              ? "Belum ada jadwal kunjungan"
              : "Tidak ada jadwal yang cocok"
          }
          description={
            items.length === 0
              ? canManage
                ? "Tambahkan jadwal praktikum atau pemakaian ruang lab pertama."
                : "Belum ada jadwal praktikum yang dipublikasikan."
              : "Coba ubah kata kunci pencarian."
          }
          action={
            items.length === 0 && canManage ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Jadwal
              </Button>
            ) : undefined
          }
        />
      ) : (
        <section
          aria-label="Daftar jadwal kunjungan"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 transition-colors hover:bg-canvas/40"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatTimeShort(item.waktu_mulai)} -{" "}
                    {formatTimeShort(item.waktu_selesai)}
                  </span>
                  {canManage && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        aria-label={`Edit jadwal ${item.nama_kegiatan}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTarget(item)}
                        aria-label={`Hapus jadwal ${item.nama_kegiatan}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-danger-bg hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                <h3 className="text-base font-bold text-ink">
                  {item.nama_kegiatan}
                </h3>

                <dl className="mt-3 space-y-2 text-sm text-ink-muted">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="h-4 w-4 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Tanggal</dt>
                    <dd>{formatShortDate(item.tanggal)}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Ruang lab</dt>
                    <dd>{item.ruang_lab}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                    <User
                      className="h-4 w-4 shrink-0 text-ink-muted"
                      aria-hidden="true"
                    />
                    <dt className="sr-only">Petugas</dt>
                    <dd>{item.petugas_nama ?? "Petugas"}</dd>
                  </div>
                </dl>
              </div>
            </article>
          ))}
        </section>
      )}

      <Modal
        open={formOpen}
        title={editing ? "Edit Jadwal Kunjungan" : "Tambah Jadwal Kunjungan"}
        description="Tentukan kegiatan, ruang laboratorium, tanggal, dan jam pemakaian."
        onClose={() => !saving && setFormOpen(false)}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-danger-text/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
            >
              {formError}
            </p>
          )}

          <div>
            <label
              htmlFor="jadwal-nama"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Nama Kegiatan
            </label>
            <input
              id="jadwal-nama"
              type="text"
              value={namaKegiatan}
              onChange={(e) => setNamaKegiatan(e.target.value)}
              placeholder="Contoh: Praktikum Fisika Dasar"
              disabled={saving}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="jadwal-ruang"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Ruang Lab
              </label>
              <input
                id="jadwal-ruang"
                type="text"
                value={ruangLab}
                onChange={(e) => setRuangLab(e.target.value)}
                placeholder="Contoh: Lab Fisika 1"
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <label
                htmlFor="jadwal-tanggal"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tanggal
              </label>
              <input
                id="jadwal-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="jadwal-mulai"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Waktu Mulai
              </label>
              <input
                id="jadwal-mulai"
                type="time"
                value={waktuMulai}
                onChange={(e) => setWaktuMulai(e.target.value)}
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <label
                htmlFor="jadwal-selesai"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Waktu Selesai
              </label>
              <input
                id="jadwal-selesai"
                type="time"
                value={waktuSelesai}
                onChange={(e) => setWaktuSelesai(e.target.value)}
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>
          </div>

          {isAdmin && (
            <div>
              <label
                htmlFor="jadwal-petugas"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Petugas Penanggung Jawab
              </label>
              <select
                id="jadwal-petugas"
                value={petugasId}
                onChange={(e) => setPetugasId(e.target.value)}
                disabled={saving}
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              >
                {petugasList.length === 0 && user && (
                  <option value={user.id}>{user.nama_lengkap}</option>
                )}
                {petugasList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama_lengkap} (@{p.username})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Simpan Perubahan" : "Simpan Jadwal"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deletingTarget !== null}
        title="Hapus Jadwal Kunjungan"
        description="Jadwal yang dihapus tidak dapat dikembalikan."
        onClose={() => !deleting && setDeletingTarget(null)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-ink">
          Yakin ingin menghapus jadwal{" "}
          <span className="font-semibold">{deletingTarget?.nama_kegiatan}</span>{" "}
          ({deletingTarget ? formatShortDate(deletingTarget.tanggal) : ""})?
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => setDeletingTarget(null)}
            disabled={deleting}
          >
            Batal
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirmDelete}
            loading={deleting}
          >
            Hapus Jadwal
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default JadwalKunjunganPage;
