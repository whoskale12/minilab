import { invoke } from "@tauri-apps/api/core";
import { supabase } from "./supabase";
import type { UserRole, UserSummary } from "../types";

const USER_SUMMARY_COLUMNS =
  "id, username, nama_lengkap, role, wajib_ganti_pw";

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Perbarui file .env terlebih dahulu.",
    );
  }
  return supabase;
}

export async function listUsersByRoles(
  roles: UserRole[],
): Promise<UserSummary[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("users")
    .select(USER_SUMMARY_COLUMNS)
    .in("role", roles)
    .order("nama_lengkap", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat data pengguna: ${error.message}`);
  }
  return (data ?? []) as UserSummary[];
}

export interface RegisterAnggotaInput {
  username: string;
  nama_lengkap: string;
  initial_password: string;
}

export async function registerAnggota(
  input: RegisterAnggotaInput,
): Promise<UserSummary> {
  const client = requireSupabase();
  const trimmedUsername = input.username.trim();
  const trimmedName = input.nama_lengkap.trim();

  const { data: existing, error: checkError } = await client
    .from("users")
    .select("id")
    .eq("username", trimmedUsername)
    .maybeSingle<{ id: string }>();

  if (checkError) {
    throw new Error(`Gagal memeriksa username: ${checkError.message}`);
  }
  if (existing) {
    throw new Error("Username sudah terdaftar. Gunakan username lain.");
  }

  const hashedPassword = await invoke<string>("hash_password", {
    password: input.initial_password,
  });

  const { data, error } = await client
    .from("users")
    .insert({
      username: trimmedUsername,
      nama_lengkap: trimmedName,
      password: hashedPassword,
      role: "anggota" as UserRole,
      wajib_ganti_pw: true,
    })
    .select(USER_SUMMARY_COLUMNS)
    .single<UserSummary>();

  if (error) {
    throw new Error(`Gagal mendaftarkan anggota: ${error.message}`);
  }
  return data;
}

export async function resetUserPassword(
  userId: string,
  newPlainPassword: string,
): Promise<void> {
  const client = requireSupabase();
  const hashedPassword = await invoke<string>("hash_password", {
    password: newPlainPassword,
  });

  const { error } = await client
    .from("users")
    .update({
      password: hashedPassword,
      wajib_ganti_pw: true,
    })
    .eq("id", userId);

  if (error) {
    throw new Error(`Gagal mereset password pengguna: ${error.message}`);
  }
}
