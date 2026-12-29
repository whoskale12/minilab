import { supabase } from "./supabase";
import type { Alat, AlatInput } from "../types";

const ALAT_COLUMNS = "id, kode_alat, nama_alat, stok_total, stok_tersedia, kondisi";

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }
  return supabase;
}

export async function listAlat(): Promise<Alat[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("alat")
    .select(ALAT_COLUMNS)
    .order("nama_alat", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat data alat: ${error.message}`);
  }
  return (data ?? []) as Alat[];
}

export async function createAlat(input: AlatInput): Promise<Alat> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("alat")
    .insert({
      kode_alat: input.kode_alat.trim(),
      nama_alat: input.nama_alat.trim(),
      stok_total: input.stok_total,
      stok_tersedia: input.stok_tersedia,
      kondisi: input.kondisi,
    })
    .select(ALAT_COLUMNS)
    .single<Alat>();

  if (error) {
    throw new Error(`Gagal menambah alat: ${error.message}`);
  }
  return data;
}

export async function updateAlat(id: string, input: AlatInput): Promise<Alat> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("alat")
    .update({
      kode_alat: input.kode_alat.trim(),
      nama_alat: input.nama_alat.trim(),
      stok_total: input.stok_total,
      stok_tersedia: input.stok_tersedia,
      kondisi: input.kondisi,
    })
    .eq("id", id)
    .select(ALAT_COLUMNS)
    .single<Alat>();

  if (error) {
    throw new Error(`Gagal memperbarui alat: ${error.message}`);
  }
  return data;
}

export async function deleteAlat(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from("alat").delete().eq("id", id);

  if (error) {
    throw new Error(`Gagal menghapus alat: ${error.message}`);
  }
}
