import { supabase } from "./supabase";
import type {
  Alat,
  CreatePeminjamanInput,
  Peminjaman,
  ReturnPeminjamanInput,
} from "../types";

const PEMINJAMAN_COLUMNS =
  "id, anggota_id, alat_id, jadwal_id, jumlah, tgl_pinjam, tgl_kembali, status, kondisi_kembali";

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }
  return supabase;
}

async function hydratePeminjaman(rows: Peminjaman[]): Promise<Peminjaman[]> {
  if (rows.length === 0) return [];
  const client = requireSupabase();

  const anggotaIds = Array.from(
    new Set(rows.map((r) => r.anggota_id).filter((id) => id !== null && id !== undefined)),
  );
  const alatIds = Array.from(
    new Set(rows.map((r) => r.alat_id).filter((id) => id !== null && id !== undefined)),
  );
  const jadwalIds = Array.from(
    new Set(rows.map((r) => r.jadwal_id).filter((id): id is string => id !== null && id !== undefined && String(id) !== "")),
  );

  const [usersRes, alatRes, jadwalRes] = await Promise.all([
    anggotaIds.length > 0
      ? client
          .from("users")
          .select("id, nama_lengkap, username")
          .in("id", anggotaIds)
      : Promise.resolve({ data: [], error: null }),
    alatIds.length > 0
      ? client.from("alat").select("id, nama_alat, kode_alat").in("id", alatIds)
      : Promise.resolve({ data: [], error: null }),
    jadwalIds.length > 0
      ? client
          .from("jadwal_kunjungan")
          .select("id, nama_kegiatan")
          .in("id", jadwalIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (usersRes.error) {
    throw new Error(`Gagal memuat data anggota peminjam: ${usersRes.error.message}`);
  }
  if (alatRes.error) {
    throw new Error(`Gagal memuat data alat peminjaman: ${alatRes.error.message}`);
  }
  if (jadwalRes.error) {
    throw new Error(`Gagal memuat data jadwal peminjaman: ${jadwalRes.error.message}`);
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

  const jadwalMap = new Map<string, string>();
  for (const row of jadwalRes.data ?? []) {
    jadwalMap.set(String(row.id), String(row.nama_kegiatan));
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
      jadwal_nama:
        row.jadwal_id !== null && row.jadwal_id !== undefined
          ? (jadwalMap.get(String(row.jadwal_id)) ?? undefined)
          : undefined,
    };
  });
}

export async function listPeminjaman(options?: {
  anggotaId?: string;
  limit?: number;
}): Promise<Peminjaman[]> {
  const client = requireSupabase();
  let query = client
    .from("peminjaman")
    .select(PEMINJAMAN_COLUMNS)
    .order("tgl_pinjam", { ascending: false })
    .order("id", { ascending: false });

  if (options?.anggotaId) {
    query = query.eq("anggota_id", options.anggotaId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Gagal memuat data peminjaman: ${error.message}`);
  }

  return hydratePeminjaman((data ?? []) as Peminjaman[]);
}

export async function createPeminjaman(
  input: CreatePeminjamanInput,
): Promise<Peminjaman> {
  const client = requireSupabase();

  const { data: alatRow, error: alatFetchError } = await client
    .from("alat")
    .select("id, stok_total, stok_tersedia, kondisi")
    .eq("id", input.alat_id)
    .single<Pick<Alat, "id" | "stok_total" | "stok_tersedia" | "kondisi">>();

  if (alatFetchError || !alatRow) {
    throw new Error("Alat yang dipilih tidak ditemukan.");
  }
  if (alatRow.kondisi !== "baik") {
    throw new Error("Alat dalam kondisi rusak dan tidak dapat dipinjam.");
  }
  if (input.jumlah < 1) {
    throw new Error("Jumlah peminjaman minimal 1.");
  }
  if (input.jumlah > alatRow.stok_tersedia) {
    throw new Error(
      `Stok tersedia tidak mencukupi (tersisa ${alatRow.stok_tersedia}).`,
    );
  }

  const { data: inserted, error: insertError } = await client
    .from("peminjaman")
    .insert({
      anggota_id: input.anggota_id,
      alat_id: input.alat_id,
      jadwal_id: input.jadwal_id || null,
      jumlah: input.jumlah,
      tgl_pinjam: input.tgl_pinjam,
      status: "dipinjam",
    })
    .select(PEMINJAMAN_COLUMNS)
    .single<Peminjaman>();

  if (insertError || !inserted) {
    throw new Error(
      `Gagal mencatat peminjaman: ${insertError?.message ?? "tidak diketahui"}`,
    );
  }

  const newStock = alatRow.stok_tersedia - input.jumlah;
  const { error: stockError } = await client
    .from("alat")
    .update({ stok_tersedia: newStock })
    .eq("id", input.alat_id);

  if (stockError) {
    // Roll back the inserted loan so stock and loan history stay consistent.
    await client.from("peminjaman").delete().eq("id", inserted.id);
    throw new Error(
      `Gagal memperbarui stok alat, transaksi dibatalkan: ${stockError.message}`,
    );
  }

  return inserted;
}

export async function returnPeminjaman(
  input: ReturnPeminjamanInput,
): Promise<void> {
  const client = requireSupabase();

  const { data: alatRow, error: alatFetchError } = await client
    .from("alat")
    .select("id, stok_total, stok_tersedia, kondisi")
    .eq("id", input.alat_id)
    .single<Pick<Alat, "id" | "stok_total" | "stok_tersedia" | "kondisi">>();

  if (alatFetchError || !alatRow) {
    throw new Error("Data alat tidak ditemukan untuk pengembalian.");
  }

  const { error: updateLoanError } = await client
    .from("peminjaman")
    .update({
      tgl_kembali: input.tgl_kembali,
      kondisi_kembali: input.kondisi_kembali,
      status: "kembali",
    })
    .eq("id", input.peminjaman_id);

  if (updateLoanError) {
    throw new Error(
      `Gagal mencatat pengembalian: ${updateLoanError.message}`,
    );
  }

  // Good returns replenish available stock; damaged returns flag the item as damaged.
  const alatUpdate =
    input.kondisi_kembali === "baik"
      ? {
          stok_tersedia: Math.min(
            alatRow.stok_total,
            alatRow.stok_tersedia + input.jumlah,
          ),
        }
      : {
          kondisi: "rusak" as const,
        };

  const { error: updateAlatError } = await client
    .from("alat")
    .update(alatUpdate)
    .eq("id", input.alat_id);

  if (updateAlatError) {
    throw new Error(
      `Pengembalian tercatat, tetapi pembaruan kondisi/stok alat gagal: ${updateAlatError.message}`,
    );
  }
}
