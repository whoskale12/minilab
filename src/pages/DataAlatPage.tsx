import { useCallback, useEffect, useMemo, useState, type FC, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncStates";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { createAlat, deleteAlat, listAlat, updateAlat } from "../lib/alat";
import type { Alat, KondisiAlat } from "../types";

type AlatFilter = "semua" | "baik" | "rusak" | "habis";

const FILTER_OPTIONS: Array<{ key: AlatFilter; label: string }> = [
  { key: "semua", label: "Semua" },
  { key: "baik", label: "Baik" },
  { key: "rusak", label: "Rusak" },
  { key: "habis", label: "Stok Habis" },
];

const DataAlatPage: FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = user?.role === "admin";

  const [items, setItems] = useState<Alat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<AlatFilter>("semua");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Alat | null>(null);
  const [kodeAlat, setKodeAlat] = useState("");
  const [namaAlat, setNamaAlat] = useState("");
  const [stokTotal, setStokTotal] = useState("1");
  const [stokTersedia, setStokTersedia] = useState("1");
  const [kondisi, setKondisi] = useState<KondisiAlat>("baik");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deletingTarget, setDeletingTarget] = useState<Alat | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAlat();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data alat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === "baik" && item.kondisi !== "baik") return false;
      if (filter === "rusak" && item.kondisi !== "rusak") return false;
      if (filter === "habis" && item.stok_tersedia > 0) return false;
      if (!query) return true;
      return (
        item.kode_alat.toLowerCase().includes(query) ||
        item.nama_alat.toLowerCase().includes(query)
      );
    });
  }, [items, search, filter]);

  const openCreateModal = () => {
    setEditing(null);
    setKodeAlat("");
    setNamaAlat("");
    setStokTotal("1");
    setStokTersedia("1");
    setKondisi("baik");
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (item: Alat) => {
    setEditing(item);
    setKodeAlat(item.kode_alat);
    setNamaAlat(item.nama_alat);
    setStokTotal(String(item.stok_total));
    setStokTersedia(String(item.stok_tersedia));
    setKondisi(item.kondisi);
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsedTotal = Number(stokTotal);
    const parsedTersedia = Number(stokTersedia);

    if (!kodeAlat.trim() || !namaAlat.trim()) {
      setFormError("Kode alat dan nama alat wajib diisi.");
      return;
    }
    if (!Number.isInteger(parsedTotal) || parsedTotal < 1) {
      setFormError("Stok total harus berupa bilangan bulat minimal 1.");
      return;
    }
    if (
      !Number.isInteger(parsedTersedia) ||
      parsedTersedia < 0 ||
      parsedTersedia > parsedTotal
    ) {
      setFormError("Stok tersedia harus antara 0 sampai stok total.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kode_alat: kodeAlat,
        nama_alat: namaAlat,
        stok_total: parsedTotal,
        stok_tersedia: parsedTersedia,
        kondisi,
      };
      if (editing) {
        await updateAlat(editing.id, payload);
        showToast("Data alat berhasil diperbarui.", "success");
      } else {
        await createAlat(payload);
        showToast("Alat baru berhasil ditambahkan.", "success");
      }
      setFormOpen(false);
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan data alat.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await deleteAlat(deletingTarget.id);
      showToast(`Alat "${deletingTarget.nama_alat}" berhasil dihapus.`, "success");
      setDeletingTarget(null);
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal menghapus alat.",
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
            ? "Kelola master data alat laboratorium, stok, dan kondisinya."
            : "Lihat ketersediaan stok dan kondisi alat laboratorium."}
        </p>
        {canManage && (
          <Button onClick={openCreateModal} className="shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Tambah Alat
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama alat..."
            aria-label="Cari kode atau nama alat"
            className="min-h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          />
        </div>

        <div
          role="group"
          aria-label="Filter kondisi alat"
          className="flex flex-wrap gap-2"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                aria-pressed={active}
                className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "bg-canvas text-ink-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Memuat daftar alat..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={
            items.length === 0
              ? "Belum ada data alat"
              : "Tidak ada alat yang cocok"
          }
          description={
            items.length === 0
              ? canManage
                ? "Tambahkan alat pertama agar dapat digunakan pada transaksi peminjaman."
                : "Admin belum menambahkan master data alat."
              : "Ubah kata kunci pencarian atau pilih filter lain."
          }
          action={
            items.length === 0 && canManage ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Tambah Alat
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-muted">
                  <th className="px-5 py-3.5">Kode</th>
                  <th className="px-4 py-3.5">Nama Alat</th>
                  <th className="px-4 py-3.5">Stok Tersedia</th>
                  <th className="px-4 py-3.5">Ketersediaan</th>
                  <th className="px-4 py-3.5">Kondisi</th>
                  {canManage && (
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredItems.map((item) => {
                  const isAvailable =
                    item.kondisi === "baik" && item.stok_tersedia > 0;
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-canvas/70"
                    >
                      <td className="px-5 py-3.5 font-semibold text-ink whitespace-nowrap">
                        {item.kode_alat}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-ink">
                        {item.nama_alat}
                      </td>
                      <td className="px-4 py-3.5 text-ink tabular-nums">
                        <span className="font-semibold">
                          {item.stok_tersedia}
                        </span>
                        <span className="text-ink-muted">
                          {" "}
                          / {item.stok_total}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          variant={isAvailable ? "tersedia" : "habis"}
                          label={isAvailable ? "Tersedia" : "Tidak Tersedia"}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          variant={item.kondisi}
                          label={item.kondisi === "baik" ? "Baik" : "Rusak"}
                        />
                      </td>
                      {canManage && (
                        <td className="px-5 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.nama_alat}`}
                              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTarget(item)}
                              aria-label={`Hapus ${item.nama_alat}`}
                              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-danger-bg hover:text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formOpen}
        title={editing ? "Edit Data Alat" : "Tambah Alat Baru"}
        description="Isi detail master alat laboratorium di bawah ini."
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="alat-kode"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Kode Alat
              </label>
              <input
                id="alat-kode"
                type="text"
                value={kodeAlat}
                onChange={(e) => setKodeAlat(e.target.value)}
                placeholder="Contoh: LAB-01"
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <label
                htmlFor="alat-kondisi"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Kondisi
              </label>
              <select
                id="alat-kondisi"
                value={kondisi}
                onChange={(e) => setKondisi(e.target.value as KondisiAlat)}
                disabled={saving}
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              >
                <option value="baik">Baik</option>
                <option value="rusak">Rusak</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="alat-nama"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Nama Alat
            </label>
            <input
              id="alat-nama"
              type="text"
              value={namaAlat}
              onChange={(e) => setNamaAlat(e.target.value)}
              placeholder="Contoh: Mikroskop Binokuler"
              disabled={saving}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="alat-stok-total"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Stok Total
              </label>
              <input
                id="alat-stok-total"
                type="number"
                min={1}
                step={1}
                value={stokTotal}
                onChange={(e) => {
                  const next = e.target.value;
                  setStokTotal(next);
                  if (!editing) {
                    setStokTersedia(next);
                  }
                }}
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <label
                htmlFor="alat-stok-tersedia"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Stok Tersedia
              </label>
              <input
                id="alat-stok-tersedia"
                type="number"
                min={0}
                step={1}
                value={stokTersedia}
                onChange={(e) => setStokTersedia(e.target.value)}
                disabled={saving}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setFormOpen(false)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Simpan Perubahan" : "Tambah Alat"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deletingTarget !== null}
        title="Hapus Data Alat"
        description="Tindakan ini akan menghapus alat dari database secara permanen."
        onClose={() => !deleting && setDeletingTarget(null)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-ink">
          Yakin ingin menghapus{" "}
          <span className="font-semibold">{deletingTarget?.nama_alat}</span> (
          {deletingTarget?.kode_alat})?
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
            Hapus Alat
          </Button>
        </div>
      </Modal>
    </div>
  );
};

export default DataAlatPage;
