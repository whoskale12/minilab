import { useState, type FC, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { isSupabaseConfigured } from "../lib/supabase";
import BrandMark from "./common/BrandMark";
import Button from "./common/Button";

const Login: FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password) {
      setErrorMsg("Username dan password wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(username, password);
      if (user.wajib_ganti_pw) {
        showToast("Anda harus mengganti password sebelum melanjutkan.", "info");
      } else {
        showToast(`Selamat datang, ${user.nama_lengkap}.`, "success");
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses login.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-canvas px-4 py-10 sm:px-6">
      <div className="w-full max-w-[400px]">
        <section
          aria-labelledby="login-heading"
          className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
        >
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandMark />
            <h1
              id="login-heading"
              className="mt-5 text-2xl font-bold tracking-tight text-ink"
            >
              Masuk ke akun
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Sistem peminjaman alat laboratorium
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-warning-text/20 bg-warning-bg px-3.5 py-3 text-sm text-warning-text"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">
                Supabase belum dikonfigurasi. Perbarui file <code>.env</code>{" "}
                dengan URL dan anon key proyek Anda.
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-text/20 bg-danger-bg px-3.5 py-3 text-sm text-danger-text"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p className="leading-snug">{errorMsg}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Username
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Masukkan username"
                disabled={submitting}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink-muted/50 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 disabled:bg-canvas"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Masukkan password"
                  disabled={submitting}
                  required
                  className="min-h-11 w-full rounded-xl border border-line bg-surface py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink-muted/50 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 disabled:bg-canvas"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan password"
                      : "Tampilkan password"
                  }
                  className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                fullWidth
                loading={submitting}
                disabled={submitting}
              >
                {submitting ? "Memverifikasi..." : "Masuk"}
              </Button>
            </div>
          </form>
        </section>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Hubungi admin laboratorium jika Anda memerlukan akun atau reset
          password.
        </p>
      </div>
    </main>
  );
};

export default Login;
