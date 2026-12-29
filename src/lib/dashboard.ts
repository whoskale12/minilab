import { listAlat } from "./alat";
import { listPeminjaman } from "./peminjaman";
import { supabase } from "./supabase";
import type { AuthUser, DashboardSummary } from "../types";

export async function fetchDashboardSummary(
  user: AuthUser,
): Promise<DashboardSummary> {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }

  const isAnggota = user.role === "anggota";

  const [alatList, recentLoans, activeCountRes, anggotaCountRes] =
    await Promise.all([
      listAlat(),
      listPeminjaman({
        anggotaId: isAnggota ? user.id : undefined,
        limit: 6,
      }),
      isAnggota
        ? supabase
            .from("peminjaman")
            .select("id", { count: "exact", head: true })
            .eq("status", "dipinjam")
            .eq("anggota_id", user.id)
        : supabase
            .from("peminjaman")
            .select("id", { count: "exact", head: true })
            .eq("status", "dipinjam"),
      isAnggota
        ? Promise.resolve({ count: 0, error: null })
        : supabase
            .from("users")
            .select("id", { count: "exact", head: true })
            .eq("role", "anggota"),
    ]);

  if (activeCountRes.error) {
    throw new Error(
      `Gagal menghitung peminjaman aktif: ${activeCountRes.error.message}`,
    );
  }
  if (anggotaCountRes.error) {
    throw new Error(
      `Gagal menghitung total anggota: ${anggotaCountRes.error.message}`,
    );
  }

  const totalAlat = alatList.reduce((acc, item) => acc + item.stok_total, 0);
  const alatTersedia = alatList
    .filter((item) => item.kondisi === "baik")
    .reduce((acc, item) => acc + item.stok_tersedia, 0);

  return {
    totalAlat,
    alatTersedia,
    sedangDipinjam: activeCountRes.count ?? 0,
    totalAnggota: anggotaCountRes.count ?? 0,
    recentPeminjaman: recentLoans,
  };
}
