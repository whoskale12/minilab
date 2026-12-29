import { invoke } from "@tauri-apps/api/core";
import { supabase } from "./supabase";
import type { LaporanCsvRow, LaporanFilter, Peminjaman } from "../types";

const PEMINJAMAN_COLUMNS =
  "id, anggota_id, alat_id, jadwal_id, jumlah, tgl_pinjam, tgl_kembali, status, kondisi_kembali";

export async function fetchLaporanPeminjaman(
  filter: LaporanFilter,
): Promise<Peminjaman[]> {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }

  let query = supabase
    .from("peminjaman")
    .select(PEMINJAMAN_COLUMNS)
    .order("tgl_pinjam", { ascending: false })
    .order("id", { ascending: false });

  if (filter.startDate) {
    query = query.gte("tgl_pinjam", filter.startDate);
  }
  if (filter.endDate) {
    const endBound = filter.endDate.includes("T")
      ? filter.endDate
      : `${filter.endDate}T23:59:59.999`;
    query = query.lte("tgl_pinjam", endBound);
  }
  if (filter.status !== "semua") {
    query = query.eq("status", filter.status);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal memuat laporan peminjaman: ${error.message}`);
  }

  const rows = (data ?? []) as Peminjaman[];
  if (rows.length === 0) return [];

  const anggotaIds = Array.from(
    new Set(rows.map((r) => r.anggota_id).filter((id) => id !== null && id !== undefined)),
  );
  const alatIds = Array.from(
    new Set(rows.map((r) => r.alat_id).filter((id) => id !== null && id !== undefined)),
  );

  const [usersRes, alatRes] = await Promise.all([
    anggotaIds.length > 0
      ? supabase
          .from("users")
          .select("id, nama_lengkap, username")
          .in("id", anggotaIds)
      : Promise.resolve({ data: [], error: null }),
    alatIds.length > 0
      ? supabase.from("alat").select("id, nama_alat, kode_alat").in("id", alatIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (usersRes.error) {
    throw new Error(`Gagal memuat data anggota laporan: ${usersRes.error.message}`);
  }
  if (alatRes.error) {
    throw new Error(`Gagal memuat data alat laporan: ${alatRes.error.message}`);
  }

  // Normalize IDs to string so int4 (number) and UUID (string) keys match consistently.
  const userMap = new Map<string, { nama: string; username: string }>();
  for (const row of usersRes.data ?? []) {
    userMap.set(String(row.id), {
      nama: String(row.nama_lengkap),
      username: String(row.username),
    });
  }

  const alatMap = new Map<string, { nama: string; kode: string }>();
  for (const row of alatRes.data ?? []) {
    alatMap.set(String(row.id), {
      nama: String(row.nama_alat),
      kode: String(row.kode_alat),
    });
  }

  return rows.map((row) => {
    const userInfo = userMap.get(String(row.anggota_id));
    const alatInfo = alatMap.get(String(row.alat_id));
    return {
      ...row,
      anggota_nama: userInfo?.nama ?? "Anggota tidak ditemukan",
      anggota_username: userInfo?.username ?? "-",
      alat_nama: alatInfo?.nama ?? "Alat tidak ditemukan",
      alat_kode: alatInfo?.kode ?? "-",
    };
  });
}

export function buildLaporanCsvRows(rows: Peminjaman[]): LaporanCsvRow[] {
  return rows.map((row) => ({
    nama_peminjam: row.anggota_nama ?? "-",
    username: row.anggota_username ?? "-",
    nama_alat: row.alat_nama ?? "-",
    jumlah: row.jumlah,
    tgl_pinjam: row.tgl_pinjam.slice(0, 10),
    tgl_kembali: row.tgl_kembali ? row.tgl_kembali.slice(0, 10) : "-",
    kondisi_kembali: row.kondisi_kembali ?? "-",
    status: row.status,
  }));
}

export function buildLaporanFileName(filter: LaporanFilter): string {
  const parts = ["laporan_peminjaman"];
  if (filter.startDate) parts.push(filter.startDate);
  if (filter.endDate) parts.push(filter.endDate);
  if (filter.status !== "semua") parts.push(filter.status);
  if (!filter.startDate && !filter.endDate) {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    parts.push(stamp);
  }
  return `${parts.join("_")}.csv`;
}

export async function exportLaporanCsv(
  rows: Peminjaman[],
  filter: LaporanFilter,
): Promise<string> {
  const payload = buildLaporanCsvRows(rows);
  const fileName = buildLaporanFileName(filter);
  return invoke<string>("export_laporan_csv", {
    rows: payload,
    fileName,
  });
}
