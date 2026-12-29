import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? "").trim();
// Strip trailing /rest/v1 because supabase-js appends it automatically.
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

const isPlaceholderUrl =
  supabaseUrl.length === 0 ||
  supabaseUrl.includes("your-project-id") ||
  !/^https?:\/\/.+/.test(supabaseUrl);

const isPlaceholderKey =
  supabaseAnonKey.length === 0 ||
  supabaseAnonKey === "your-supabase-anon-key";

export const isSupabaseConfigured = !isPlaceholderUrl && !isPlaceholderKey;

// Guard createClient so placeholder .env values show an inline notice instead of crashing on boot.
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
