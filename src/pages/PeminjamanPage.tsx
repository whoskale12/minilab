import { useCallback, useEffect, useMemo, useState, type FC, type FormEvent } from "react";
import { Plus, RotateCcw, Search } from "lucide-react";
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
import { listAlat } from "../lib/alat";
import { listUsersByRoles } from "../lib/anggota";
import { formatShortDate, todayIsoDate } from "../lib/format";
import { listJadwal } from "../lib/jadwal";
import {
  createPeminjaman,
  listPeminjaman,
  returnPeminjaman,
} from "../lib/peminjaman";
import type {
  Alat,
  JadwalKunjungan,
  KondisiAlat,
  Peminjaman,
  UserSummary,
} from "../types";

type StatusFilter = "semua" | "dipinjam" | "kembali";

const PeminjamanPage: FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = user?.role === "admin" || user?.role === "petugas";
  const isAnggota = user?.role === "anggota";

  const [loans, setLoans] = useState<Peminjaman[]>([]);
  const [anggotaList, setAnggotaList] = useState<UserSummary[]>([]);
  const [alatList, setAlatList] = useState<Alat[]>([]);
  const [jadwalList, setJadwalList] = useState<JadwalKunjungan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("semua");

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedAnggotaId, setSelectedAnggotaId] = useState("");
  const [selectedAlatId, setSelectedAlatId] = useState("");
  const [selectedJadwalId, setSelectedJadwalId] = useState("");
  const [jumlah, setJumlah] = useState("1");
  const [tglPinjam, setTglPinjam] = useState(todayIsoDate());
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [returnTarget, setReturnTarget] = useState<Peminjaman | null>(null);
  const [tglKembali, setTglKembali] = useState(todayIsoDate());
  const [kondisiKembali, setKondisiKembali] = useState<KondisiAlat>("baik");
  const [returnError, setReturnError] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [loanRows, alatRows, anggotaRows, jadwalRows] = await Promise.all([
        listPeminjaman({ anggotaId: isAnggota ? user.id : undefined }),
        canManage ? listAlat() : Promise.resolve([]),
        canManage ? listUsersByRoles(["anggota"]) : Promise.resolve([]),
        canManage ? listJadwal() : Promise.resolve([]),
      ]);
      setLoans(loanRows);
      setAlatList(alatRows);
      setAnggotaList(anggotaRows);
      setJadwalList(jadwalRows);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data peminjaman.",
      );
    } finally {
      setLoading(false);
    }
  }, [user, canManage, isAnggota]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Only items in good condition with positive stock can be borrowed.
  const borrowableAlat = useMemo(
    () =>
      alatList.filter(
        (item) => item.kondisi === "baik" && item.stok_tersedia > 0,
      ),
    [alatList],
  );

  const selectedAlat = useMemo(
    () =>
      borrowableAlat.find(
        (item) => String(item.id) === String(selectedAlatId),
      ) ?? null,
    [borrowableAlat, selectedAlatId],
  );

  const filteredLoans = useMemo(() => {
    const query = search.trim().toLowerCase();
    return loans.filter((loan) => {
      if (statusFilter !== "semua" && loan.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        (loan.anggota_nama ?? "").toLowerCase().includes(query) ||
        (loan.anggota_username ?? "").toLowerCase().includes(query) ||
        (loan.alat_nama ?? "").toLowerCase().includes(query) ||
        (loan.alat_kode ?? "").toLowerCase().includes(query)
      );
    });
  }, [loans, search, statusFilter]);

  const openCreateModal = () => {
    setSelectedAnggotaId(
      anggotaList[0] ? String(anggotaList[0].id) : "",
    );
    setSelectedAlatId(
      borrowableAlat[0] ? String(borrowableAlat[0].id) : "",
    );
    setSelectedJadwalId("");
    setJumlah("1");
    setTglPinjam(todayIsoDate());
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateError(null);

    if (!selectedAnggotaId) {
      setCreateError("Pilih anggota peminjam terlebih dahulu.");
      return;
    }
    if (!selectedAlatId || !selectedAlat) {
      setCreateError("Pilih alat yang tersedia dalam kondisi baik.");
      return;
    }
    const parsedJumlah = Number(jumlah);
    if (!Number.isInteger(parsedJumlah) || parsedJumlah < 1) {
      setCreateError("Jumlah peminjaman minimal 1.");
      return;
    }
    if (parsedJumlah > selectedAlat.stok_tersedia) {
      setCreateError(
        `Jumlah melebihi stok tersedia (${selectedAlat.stok_tersedia}).`,
      );
      return;
    }
    if (!tglPinjam) {
      setCreateError("Tanggal pinjam wajib diisi.");
      return;
    }

    setCreating(true);
    try {
      await createPeminjaman({
        anggota_id: selectedAnggotaId,
        alat_id: selectedAlatId,
        jadwal_id: selectedJadwalId || null,
        jumlah: parsedJumlah,
        tgl_pinjam: tglPinjam,
      });
      setCreateOpen(false);
      showToast("Peminjaman berhasil dicatat dan stok diperbarui.", "success");
      await loadData();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Gagal mencatat peminjaman.",
      );
    } finally {
      setCreating(false);
    }
  };

  const openReturnModal = (loan: Peminjaman) => {
    setReturnTarget(loan);
    setTglKembali(todayIsoDate());
    setKondisiKembali("baik");
    setReturnError(null);
  };

  const handleReturnSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!returnTarget) return;
    setReturnError(null);

    if (!tglKembali) {
      setReturnError("Tanggal pengembalian wajib diisi.");
      return;
    }
    if (tglKembali < returnTarget.tgl_pinjam.slice(0, 10)) {
      setReturnError(
        "Tanggal pengembalian tidak boleh sebelum tanggal pinjam.",
      );
      return;
    }

    setReturning(true);
    try {
      await returnPeminjaman({
        peminjaman_id: returnTarget.id,
        alat_id: returnTarget.alat_id,
        jumlah: returnTarget.jumlah,
        tgl_kembali: tglKembali,
        kondisi_kembali: kondisiKembali,
      });
      setReturnTarget(null);
      showToast(
        kondisiKembali === "baik"
          ? "Pengembalian dicatat dan stok tersedia ditambah kembali."
          : "Pengembalian dicatat. Alat ditandai rusak agar tidak terpinjam ulang.",
        kondisiKembali === "baik" ? "success" : "info",
      );
      await loadData();
    } catch (err) {
      setReturnError(
        err instanceof Error ? err.message : "Gagal mencatat pengembalian.",
      );
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          {canManage
            ? "Catat transaksi peminjaman baru dan proses pengembalian beserta kondisi alat."
            : "Pantau riwayat peminjaman dan status pengembalian alat Anda."}
        </p>
        {canManage && (
          <Button onClick={openCreateModal} className="shrink-0">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Catat Peminjaman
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
            placeholder={
              canManage
                ? "Cari anggota atau alat..."
                : "Cari nama atau kode alat..."
            }
            aria-label="Cari transaksi peminjaman"
            className="min-h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          />
        </div>

        <div
          role="group"
          aria-label="Filter status peminjaman"
          className="flex flex-wrap gap-2"
        >
          {(["semua", "dipinjam", "kembali"] as StatusFilter[]).map((key) => {
            const active = statusFilter === key;
            const label =
              key === "semua"
                ? "Semua"
                : key === "dipinjam"
                  ? "Dipinjam"
                  : "Kembali";
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                aria-pressed={active}
                className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "bg-canvas text-ink-muted hover:bg-surface-hover hover:text-ink"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <LoadingState message="Memuat data peminjaman..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredLoans.length === 0 ? (
        <EmptyState
          title={
            loans.length === 0
              ? "Belum ada transaksi peminjaman"
              : "Tidak ada transaksi yang cocok"
          }
          description={
            loans.length === 0
              ? canManage
                ? "Catat peminjaman alat pertama untuk mulai melacak ketersediaan stok."
                : "Anda belum pernah meminjam alat laboratorium."
              : "Ubah kata kunci pencarian atau pilih filter status lain."
          }
          action={
            loans.length === 0 && canManage ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Catat Peminjaman
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-muted">
                  <th className="px-5 py-3.5">Tgl Pinjam</th>
                  {!isAnggota && <th className="px-4 py-3.5">Anggota</th>}
                  <th className="px-4 py-3.5">Alat</th>
                  <th className="px-4 py-3.5">Jumlah</th>
                  <th className="px-4 py-3.5">Jadwal</th>
                  <th className="px-4 py-3.5">Tgl Kembali</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Kondisi Kembali</th>
                  {canManage && (
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredLoans.map((loan) => (
                  <tr
                    key={loan.id}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 text-ink whitespace-nowrap">
                      {formatShortDate(loan.tgl_pinjam)}
                    </td>
                    {!isAnggota && (
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink">
                          {loan.anggota_nama}
                        </p>
                        <p className="text-xs text-ink-muted">
                          @{loan.anggota_username}
                        </p>
                      </td>
                    )}
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-ink">{loan.alat_nama}</p>
                      <p className="text-xs text-ink-muted">{loan.alat_kode}</p>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-ink tabular-nums">
                      {loan.jumlah}
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">
                      {loan.jadwal_nama ?? "-"}
                    </td>
                    <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                      {formatShortDate(loan.tgl_kembali)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        variant={
                          loan.status === "dipinjam" ? "dipinjam" : "kembali"
                        }
                        label={
                          loan.status === "dipinjam" ? "Dipinjam" : "Kembali"
                        }
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      {loan.kondisi_kembali ? (
                        <StatusBadge
                          variant={loan.kondisi_kembali}
                          label={
                            loan.kondisi_kembali === "baik" ? "Baik" : "Rusak"
                          }
                        />
                      ) : (
                        <span className="text-xs text-ink-muted">-</span>
                      )}
                    </td>
                    {canManage && (
                      <td className="px-5 py-2.5 text-right">
                        {loan.status === "dipinjam" ? (
                          <Button
                            variant="secondary"
                            onClick={() => openReturnModal(loan)}
                            className="px-3.5 py-2 text-xs"
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Kembalikan
                          </Button>
                        ) : (
                          <span className="text-xs text-ink-muted">
                            Selesai
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        title="Catat Peminjaman Baru"
        description="Hanya alat dengan kondisi baik dan stok tersedia yang dapat dipilih."
        onClose={() => !creating && setCreateOpen(false)}
      >
        <form onSubmit={handleCreateSubmit} noValidate className="space-y-4">
          {createError && (
            <p
              role="alert"
              className="rounded-xl border border-danger-text/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
            >
              {createError}
            </p>
          )}

          <div>
            <label
              htmlFor="loan-anggota"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Anggota Peminjam
            </label>
            <select
              id="loan-anggota"
              value={selectedAnggotaId}
              onChange={(e) => setSelectedAnggotaId(e.target.value)}
              disabled={creating || anggotaList.length === 0}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            >
              {anggotaList.length === 0 && (
                <option value="">Belum ada anggota terdaftar</option>
              )}
              {anggotaList.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama_lengkap} (@{a.username})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="loan-alat"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Alat Laboratorium
            </label>
            <select
              id="loan-alat"
              value={selectedAlatId}
              onChange={(e) => {
                setSelectedAlatId(e.target.value);
                setJumlah("1");
              }}
              disabled={creating || borrowableAlat.length === 0}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            >
              {borrowableAlat.length === 0 && (
                <option value="">
                  Tidak ada alat siap pinjam (stok 0 atau rusak)
                </option>
              )}
              {borrowableAlat.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nama_alat} ({a.kode_alat}) - tersedia {a.stok_tersedia}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="loan-jumlah"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Jumlah
              </label>
              <input
                id="loan-jumlah"
                type="number"
                min={1}
                max={selectedAlat?.stok_tersedia ?? 1}
                step={1}
                value={jumlah}
                onChange={(e) => setJumlah(e.target.value)}
                disabled={creating || !selectedAlat}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <div>
              <label
                htmlFor="loan-tanggal"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tanggal Pinjam
              </label>
              <input
                id="loan-tanggal"
                type="date"
                value={tglPinjam}
                onChange={(e) => setTglPinjam(e.target.value)}
                disabled={creating}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="loan-jadwal"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Jadwal Kunjungan (opsional)
            </label>
            <select
              id="loan-jadwal"
              value={selectedJadwalId}
              onChange={(e) => setSelectedJadwalId(e.target.value)}
              disabled={creating}
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            >
              <option value="">Tanpa jadwal terkait</option>
              {jadwalList.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.nama_kegiatan} ({formatShortDate(j.tanggal)})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Batal
            </Button>
            <Button
              type="submit"
              loading={creating}
              disabled={borrowableAlat.length === 0 || anggotaList.length === 0}
            >
              Simpan Peminjaman
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={returnTarget !== null}
        title="Proses Pengembalian Alat"
        description="Catat tanggal pengembalian dan periksa kondisi alat."
        onClose={() => !returning && setReturnTarget(null)}
        maxWidthClass="max-w-md"
      >
        {returnTarget && (
          <form onSubmit={handleReturnSubmit} noValidate className="space-y-4">
            {returnError && (
              <p
                role="alert"
                className="rounded-xl border border-danger-text/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
              >
                {returnError}
              </p>
            )}

            <dl className="space-y-1.5 rounded-xl border border-line bg-canvas p-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Anggota</dt>
                <dd className="font-semibold text-ink">
                  {returnTarget.anggota_nama}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Alat</dt>
                <dd className="font-semibold text-ink">
                  {returnTarget.alat_nama} ({returnTarget.jumlah} unit)
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Tanggal Pinjam</dt>
                <dd className="font-medium text-ink">
                  {formatShortDate(returnTarget.tgl_pinjam)}
                </dd>
              </div>
            </dl>

            <div>
              <label
                htmlFor="return-date"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tanggal Kembali
              </label>
              <input
                id="return-date"
                type="date"
                value={tglKembali}
                onChange={(e) => setTglKembali(e.target.value)}
                disabled={returning}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-ink">
                Kondisi Alat Saat Dikembalikan
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    kondisiKembali === "baik"
                      ? "border-success-text bg-success-bg text-success-text"
                      : "border-line bg-surface text-ink hover:bg-surface-hover"
                  }`}
                >
                  <input
                    type="radio"
                    name="kondisi_kembali"
                    value="baik"
                    checked={kondisiKembali === "baik"}
                    onChange={() => setKondisiKembali("baik")}
                    className="accent-success-text"
                  />
                  <span>Baik</span>
                </label>

                <label
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    kondisiKembali === "rusak"
                      ? "border-danger-text bg-danger-bg text-danger-text"
                      : "border-line bg-surface text-ink hover:bg-surface-hover"
                  }`}
                >
                  <input
                    type="radio"
                    name="kondisi_kembali"
                    value="rusak"
                    checked={kondisiKembali === "rusak"}
                    onChange={() => setKondisiKembali("rusak")}
                    className="accent-danger-text"
                  />
                  <span>Rusak</span>
                </label>
              </div>
              <p className="text-xs text-ink-muted">
                {kondisiKembali === "baik"
                  ? "Stok tersedia akan ditambah kembali sejumlah barang yang dipinjam."
                  : "Stok tersedia tidak ditambah dan kondisi alat diubah menjadi rusak agar tidak terpinjam ulang."}
              </p>
            </fieldset>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setReturnTarget(null)}
                disabled={returning}
              >
                Batal
              </Button>
              <Button type="submit" loading={returning}>
                Konfirmasi Kembali
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default PeminjamanPage;
