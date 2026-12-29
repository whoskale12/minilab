import { invoke } from "@tauri-apps/api/core";
import { supabase } from "./supabase";
import type { AuthUser, DbUserRow } from "../types";

// Uses `username` and `password` columns on `users` per Tahap 1 specification.
const USER_SELECT_COLUMNS =
  "id, username, password, nama_lengkap, role, wajib_ganti_pw";

export function validateNewPassword(
  newPassword: string,
  confirmPassword: string,
): string | null {
  if (!newPassword) {
    return "Password baru wajib diisi.";
  }
  if (newPassword.length < 8) {
    return "Password baru minimal 8 karakter.";
  }
  if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return "Password baru harus mengandung huruf dan angka.";
  }
  if (newPassword !== confirmPassword) {
    return "Konfirmasi password tidak cocok.";
  }
  return null;
}

export async function authenticateUser(
  username: string,
  password: string,
): Promise<AuthUser> {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file .env.",
    );
  }

  const trimmedUsername = username.trim();
  const { data, error } = await supabase
    .from("users")
    .select(USER_SELECT_COLUMNS)
    .eq("username", trimmedUsername)
    .maybeSingle<DbUserRow>();

  if (error) {
    throw new Error(`Gagal menghubungi database: ${error.message}`);
  }

  if (!data || !data.password) {
    throw new Error("Username atau password salah.");
  }

  const isMatch = await invoke<boolean>("verify_password", {
    password,
    hash: data.password,
  });

  if (!isMatch) {
    throw new Error("Username atau password salah.");
  }

  return {
    id: data.id,
    username: data.username,
    nama_lengkap: data.nama_lengkap,
    role: data.role,
    wajib_ganti_pw: Boolean(data.wajib_ganti_pw),
  };
}

export async function updateUserPassword(
  userId: string,
  newPassword: string,
): Promise<void> {
  if (!supabase) {
    throw new Error(
      "Koneksi Supabase belum dikonfigurasi. Periksa kembali file .env.",
    );
  }

  const { data: currentRow, error: fetchError } = await supabase
    .from("users")
    .select("password")
    .eq("id", userId)
    .single<{ password: string }>();

  if (fetchError || !currentRow) {
    throw new Error("Gagal memverifikasi password saat ini.");
  }

  const isSamePassword = await invoke<boolean>("verify_password", {
    password: newPassword,
    hash: currentRow.password,
  });

  if (isSamePassword) {
    throw new Error("Password baru tidak boleh sama dengan password lama.");
  }

  const hashedPassword = await invoke<string>("hash_password", {
    password: newPassword,
  });

  const { error: updateError } = await supabase
    .from("users")
    .update({
      password: hashedPassword,
      wajib_ganti_pw: false,
    })
    .eq("id", userId);

  if (updateError) {
    throw new Error(`Gagal menyimpan password baru: ${updateError.message}`);
  }
}
