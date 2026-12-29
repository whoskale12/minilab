import { useCallback, useEffect, useState, type FC } from "react";
import { ArrowRight, Box, CheckCircle2, Clock, Users } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncStates";
import StatusBadge from "../components/common/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { fetchDashboardSummary } from "../lib/dashboard";
import { formatShortDate } from "../lib/format";
import type { DashboardSummary, PageKey } from "../types";

interface DashboardPageProps {
  onNavigate: (page: PageKey) => void;
}

const DashboardPage: FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardSummary(user);
      setSummary(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat ringkasan dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!user) return null;

  if (loading) {
    return <LoadingState message="Memuat ringkasan laboratorium..." />;
  }

  if (error || !summary) {
    return (
      <ErrorState
        message={error ?? "Data dashboard tidak tersedia."}
        onRetry={loadData}
      />
    );
  }

  const isAnggota = user.role === "anggota";

  const statCards = isAnggota
    ? [
        {
          label: "Alat Siap Pinjam",
          value: summary.alatTersedia,
          note: `dari ${summary.totalAlat} unit terdaftar`,
          icon: CheckCircle2,
          tone: "bg-success-bg text-success-text",
        },
        {
          label: "Pinjaman Aktif Saya",
          value: summary.sedangDipinjam,
          note: "sedang Anda gunakan",
          icon: Clock,
          tone: "bg-warning-bg text-warning-text",
        },
        {
          label: "Aktivitas Terbaru",
          value: summary.recentPeminjaman.length,
          note: "catatan terakhir ditampilkan",
          icon: Box,
          tone: "bg-accent-soft text-accent",
        },
      ]
    : [
        {
          label: "Total Unit Alat",
          value: summary.totalAlat,
          note: "seluruh stok terdaftar",
          icon: Box,
          tone: "bg-accent-soft text-accent",
        },
        {
          label: "Alat Tersedia",
          value: summary.alatTersedia,
          note: "kondisi baik dan siap pinjam",
          icon: CheckCircle2,
          tone: "bg-success-bg text-success-text",
        },
        {
          label: "Sedang Dipinjam",
          value: summary.sedangDipinjam,
          note: "transaksi belum kembali",
          icon: Clock,
          tone: "bg-warning-bg text-warning-text",
        },
        {
          label: "Total Anggota",
          value: summary.totalAnggota,
          note: "akun mahasiswa terdaftar",
          icon: Users,
          tone: "bg-accent-soft text-accent",
        },
      ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Halo, {user.nama_lengkap}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {isAnggota
              ? "Pantau ketersediaan alat dan riwayat peminjaman Anda."
              : "Ringkasan stok alat, anggota, dan transaksi peminjaman terbaru."}
          </p>
        </div>
      </div>

      <section
        aria-label="Ringkasan statistik"
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isAnggota ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}
      >
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-2xl border border-line bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-muted">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-ink tabular-nums">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-2 text-xs text-ink-muted">{card.note}</p>
            </article>
          );
        })}
      </section>

      <section
        aria-labelledby="recent-loans-heading"
        className="rounded-2xl border border-line bg-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h3
              id="recent-loans-heading"
              className="text-base font-bold text-ink"
            >
              {isAnggota
                ? "Riwayat Peminjaman Terbaru"
                : "Aktivitas Peminjaman Terbaru"}
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              Menampilkan hingga 6 transaksi terakhir dari database.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("peminjaman")}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Lihat semua
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {summary.recentPeminjaman.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState
              title="Belum ada transaksi peminjaman"
              description={
                isAnggota
                  ? "Anda belum memiliki catatan peminjaman alat."
                  : "Catat peminjaman pertama di menu Peminjaman agar aktivitas muncul di sini."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-muted">
                  <th className="px-5 py-3 sm:px-6">Tanggal Pinjam</th>
                  {!isAnggota && <th className="px-4 py-3">Anggota</th>}
                  <th className="px-4 py-3">Alat</th>
                  <th className="px-4 py-3">Jumlah</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 sm:px-6">Kondisi Kembali</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {summary.recentPeminjaman.map((loan) => (
                  <tr
                    key={loan.id}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 text-ink whitespace-nowrap sm:px-6">
                      {formatShortDate(loan.tgl_pinjam)}
                    </td>
                    {!isAnggota && (
                      <td className="px-4 py-3.5 font-medium text-ink">
                        {loan.anggota_nama}
                      </td>
                    )}
                    <td className="px-4 py-3.5 text-ink">
                      <span className="font-medium">{loan.alat_nama}</span>
                      <span className="ml-1.5 text-xs text-ink-muted">
                        ({loan.alat_kode})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-ink tabular-nums">
                      {loan.jumlah}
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
                    <td className="px-5 py-3.5 sm:px-6">
                      {loan.kondisi_kembali ? (
                        <StatusBadge
                          variant={loan.kondisi_kembali}
                          label={
                            loan.kondisi_kembali === "baik" ? "Baik" : "Rusak"
                          }
                        />
                      ) : (
                        <span className="text-xs text-ink-muted">
                          Belum kembali
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
