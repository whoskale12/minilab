export type UserRole = "admin" | "petugas" | "anggota";

export type KondisiAlat = "baik" | "rusak";

export type StatusPeminjaman = "dipinjam" | "kembali";

export type PageKey =
  | "dashboard"
  | "alat"
  | "anggota"
  | "jadwal"
  | "peminjaman"
  | "laporan";

export interface AuthUser {
  id: string;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  wajib_ganti_pw: boolean;
}

export interface DbUserRow extends AuthUser {
  password: string;
}

export interface UserSummary {
  id: string;
  username: string;
  nama_lengkap: string;
  role: UserRole;
  wajib_ganti_pw: boolean;
}

export interface Alat {
  id: string;
  kode_alat: string;
  nama_alat: string;
  stok_total: number;
  stok_tersedia: number;
  kondisi: KondisiAlat;
}

export interface AlatInput {
  kode_alat: string;
  nama_alat: string;
  stok_total: number;
  stok_tersedia: number;
  kondisi: KondisiAlat;
}

export interface JadwalKunjungan {
  id: string;
  nama_kegiatan: string;
  ruang_lab: string;
  tanggal: string;
  waktu_mulai: string;
  waktu_selesai: string;
  petugas_id: string;
  petugas_nama?: string;
}

export interface JadwalInput {
  nama_kegiatan: string;
  ruang_lab: string;
  tanggal: string;
  waktu_mulai: string;
  waktu_selesai: string;
  petugas_id: string;
}

export interface Peminjaman {
  id: string;
  anggota_id: string;
  alat_id: string;
  jadwal_id: string | null;
  jumlah: number;
  tgl_pinjam: string;
  tgl_kembali: string | null;
  status: StatusPeminjaman;
  kondisi_kembali: KondisiAlat | null;
  anggota_nama?: string;
  anggota_username?: string;
  alat_nama?: string;
  alat_kode?: string;
  jadwal_nama?: string;
}

export interface CreatePeminjamanInput {
  anggota_id: string;
  alat_id: string;
  jadwal_id: string | null;
  jumlah: number;
  tgl_pinjam: string;
}

export interface ReturnPeminjamanInput {
  peminjaman_id: string;
  alat_id: string;
  jumlah: number;
  tgl_kembali: string;
  kondisi_kembali: KondisiAlat;
}

export interface DashboardSummary {
  totalAlat: number;
  alatTersedia: number;
  sedangDipinjam: number;
  totalAnggota: number;
  recentPeminjaman: Peminjaman[];
}

export interface LaporanCsvRow {
  nama_peminjam: string;
  username: string;
  nama_alat: string;
  jumlah: number;
  tgl_pinjam: string;
  tgl_kembali: string;
  kondisi_kembali: string;
  status: string;
}

export interface LaporanFilter {
  startDate: string;
  endDate: string;
  status: "semua" | StatusPeminjaman;
}

export type ToastType = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}
