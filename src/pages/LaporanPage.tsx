import { useCallback, useEffect, useMemo, useState, type FC } from "react";
import { Download, RotateCcw } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncStates";
import Button from "../components/common/Button";
import StatusBadge from "../components/common/StatusBadge";
import { useToast } from "../hooks/useToast";
import { formatShortDate } from "../lib/format";
import { exportLaporanCsv, fetchLaporanPeminjaman } from "../lib/laporan";
import type { LaporanFilter, Peminjaman, StatusPeminjaman } from "../types";

type StatusFilter = "semua" | StatusPeminjaman;

const STATUS_OPTIONS: Array<{ key: StatusFilter; label: string }> = [
  { key: "semua", label: "Semua" },
  { key: "dipinjam", label: "Dipinjam" },
  { key: "kembali", label: "Kembali" },
];

const LaporanPage: FC = () => {
  const { showToast } = useToast();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState<StatusFilter>("semua");

  const [rows, setRows] = useState<Peminjaman[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const filter: LaporanFilter = useMemo(
    () => ({ startDate, endDate, status }),
    [startDate, endDate, status],
  );

  const isDateRangeInvalid =
    Boolean(startDate) && Boolean(endDate) && endDate < startDate;

  const loadData = useCallback(async () => {
    if (isDateRangeInvalid) {
      setRows([]);
      setError("Tanggal akhir tidak boleh sebelum tanggal mulai.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchLaporanPeminjaman(filter);
      setRows(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat laporan peminjaman.",
      );
    } finally {
      setLoading(false);
    }
  }, [filter, isDateRangeInvalid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    let dipinjam = 0;
    let kembali = 0;
    let rusak = 0;
    for (const row of rows) {
      if (row.status === "dipinjam") dipinjam += 1;
      if (row.status === "kembali") kembali += 1;
      if (row.kondisi_kembali === "rusak") rusak += 1;
    }
    return {
      total: rows.length,
      dipinjam,
      kembali,
      rusak,
    };
  }, [rows]);

  const handleResetFilters = () => {
    setStartDate("");
    setEndDate("");
    setStatus("semua");
  };

  const handleExportCsv = async () => {
    if (rows.length === 0) return;
    setExporting(true);
    try {
      const savedPath = await exportLaporanCsv(rows, filter);
      showToast(`Laporan berhasil disimpan ke: ${savedPath}`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mengekspor laporan CSV.",
        "error",
      );
    } finally {
      setExporting(false);
    }
  };

  const hasActiveFilter =
    Boolean(startDate) || Boolean(endDate) || status !== "semua";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          Rekap peminjaman alat laboratorium berdasarkan rentang tanggal dan
          status, siap diekspor ke CSV.
        </p>
        <Button
          onClick={handleExportCsv}
          loading={exporting}
          disabled={loading || exporting || rows.length === 0 || isDateRangeInvalid}
          className="shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Ekspor CSV
        </Button>
      </div>

      <section
        aria-label="Filter laporan"
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 lg:flex-row lg:items-end lg:justify-between"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-end">
          <div>
            <label
              htmlFor="laporan-start"
              className="mb-1.5 block text-xs font-semibold text-ink-muted"
            >
              Dari Tanggal Pinjam
            </label>
            <input
              id="laporan-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 lg:w-44"
            />
          </div>

          <div>
            <label
              htmlFor="laporan-end"
              className="mb-1.5 block text-xs font-semibold text-ink-muted"
            >
              Sampai Tanggal Pinjam
            </label>
            <input
              id="laporan-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-ink focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 lg:w-44"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter status laporan"
            className="flex flex-wrap gap-2"
          >
            {STATUS_OPTIONS.map((opt) => {
              const active = status === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatus(opt.key)}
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

          {hasActiveFilter && (
            <Button
              variant="secondary"
              onClick={handleResetFilters}
              className="px-3.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </section>

      <section
        aria-label="Ringkasan total laporan"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-medium text-ink-muted">Total Transaksi</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-ink tabular-nums">
            {loading ? "-" : stats.total}
          </p>
        </article>
        <article className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-medium text-ink-muted">Sedang Dipinjam</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-warning-text tabular-nums">
            {loading ? "-" : stats.dipinjam}
          </p>
        </article>
        <article className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-medium text-ink-muted">Sudah Kembali</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-success-text tabular-nums">
            {loading ? "-" : stats.kembali}
          </p>
        </article>
        <article className="rounded-2xl border border-line bg-surface p-5">
          <p className="text-sm font-medium text-ink-muted">Kembali Rusak</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-danger-text tabular-nums">
            {loading ? "-" : stats.rusak}
          </p>
        </article>
      </section>

      {loading ? (
        <LoadingState message="Memuat laporan peminjaman..." />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={isDateRangeInvalid ? handleResetFilters : loadData}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Tidak ada data laporan"
          description={
            hasActiveFilter
              ? "Tidak ditemukan transaksi peminjaman pada filter yang dipilih. Ubah rentang tanggal atau status."
              : "Belum ada transaksi peminjaman di database untuk dilaporkan."
          }
          action={
            hasActiveFilter ? (
              <Button variant="secondary" onClick={handleResetFilters}>
                Reset Filter
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-muted">
                  <th className="px-5 py-3.5">Tanggal Pinjam</th>
                  <th className="px-4 py-3.5">Peminjam</th>
                  <th className="px-4 py-3.5">Username</th>
                  <th className="px-4 py-3.5">Alat</th>
                  <th className="px-4 py-3.5">Jumlah</th>
                  <th className="px-4 py-3.5">Tanggal Kembali</th>
                  <th className="px-4 py-3.5">Kondisi Kembali</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 text-ink whitespace-nowrap">
                      {formatShortDate(row.tgl_pinjam)}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-ink">
                      {row.anggota_nama}
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">
                      @{row.anggota_username}
                    </td>
                    <td className="px-4 py-3.5 text-ink">
                      <span className="font-medium">{row.alat_nama}</span>
                      <span className="ml-1.5 text-xs text-ink-muted">
                        ({row.alat_kode})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-ink tabular-nums">
                      {row.jumlah}
                    </td>
                    <td className="px-4 py-3.5 text-ink whitespace-nowrap">
                      {formatShortDate(row.tgl_kembali)}
                    </td>
                    <td className="px-4 py-3.5">
                      {row.kondisi_kembali ? (
                        <StatusBadge
                          variant={row.kondisi_kembali}
                          label={
                            row.kondisi_kembali === "baik" ? "Baik" : "Rusak"
                          }
                        />
                      ) : (
                        <span className="text-xs text-ink-muted">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={
                          row.status === "dipinjam" ? "dipinjam" : "kembali"
                        }
                        label={
                          row.status === "dipinjam" ? "Dipinjam" : "Kembali"
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default LaporanPage;
