import { supabase } from "./supabase";
import type { JadwalInput, JadwalKunjungan } from "../types";

const JADWAL_COLUMNS =
  "id, nama_kegiatan, ruang_lab, tanggal, waktu_mulai, waktu_selesai, petugas_id";

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }
  return supabase;
}

export async function listJadwal(): Promise<JadwalKunjungan[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("jadwal_kunjungan")
    .select(JADWAL_COLUMNS)
    .order("tanggal", { ascending: true })
    .order("waktu_mulai", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat jadwal kunjungan: ${error.message}`);
  }

  const rows = (data ?? []) as JadwalKunjungan[];
  const petugasIds = Array.from(
    new Set(rows.map((row) => row.petugas_id).filter(Boolean)),
  );

  if (petugasIds.length === 0) {
    return rows;
  }

  const { data: usersData, error: usersError } = await client
    .from("users")
    .select("id, nama_lengkap")
    .in("id", petugasIds);

  if (usersError) {
    throw new Error(`Gagal memuat nama petugas jadwal: ${usersError.message}`);
  }

  // Normalize IDs to string so int4 (number) and UUID (string) keys match consistently.
  const nameMap = new Map<string, string>();
  for (const user of usersData ?? []) {
    nameMap.set(String(user.id), String(user.nama_lengkap));
  }

  return rows.map((row) => ({
    ...row,
    petugas_nama: nameMap.get(String(row.petugas_id)) ?? "Petugas",
  }));
}

export async function createJadwal(
  input: JadwalInput,
): Promise<JadwalKunjungan> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("jadwal_kunjungan")
    .insert({
      nama_kegiatan: input.nama_kegiatan.trim(),
      ruang_lab: input.ruang_lab.trim(),
      tanggal: input.tanggal,
      waktu_mulai: input.waktu_mulai,
      waktu_selesai: input.waktu_selesai,
      petugas_id: input.petugas_id,
    })
    .select(JADWAL_COLUMNS)
    .single<JadwalKunjungan>();

  if (error) {
    throw new Error(`Gagal membuat jadwal: ${error.message}`);
  }
  return data;
}

export async function updateJadwal(
  id: string,
  input: JadwalInput,
): Promise<JadwalKunjungan> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("jadwal_kunjungan")
    .update({
      nama_kegiatan: input.nama_kegiatan.trim(),
      ruang_lab: input.ruang_lab.trim(),
      tanggal: input.tanggal,
      waktu_mulai: input.waktu_mulai,
      waktu_selesai: input.waktu_selesai,
      petugas_id: input.petugas_id,
    })
    .eq("id", id)
    .select(JADWAL_COLUMNS)
    .single<JadwalKunjungan>();

  if (error) {
    throw new Error(`Gagal memperbarui jadwal: ${error.message}`);
  }
  return data;
}

export async function deleteJadwal(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from("jadwal_kunjungan").delete().eq("id", id);

  if (error) {
    throw new Error(`Gagal menghapus jadwal: ${error.message}`);
  }
}
