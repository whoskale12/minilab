import { useEffect, useRef, useState, type FC, type FormEvent } from "react";
import { AlertCircle, Eye, EyeOff, Lock, LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { validateNewPassword } from "../lib/auth";
import Button from "./common/Button";

const ChangePasswordModal: FC = () => {
  const { user, changePassword, logout } = useAuth();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInputRef.current?.focus();

    // Prevent closing the mandatory blocker modal with Escape.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateNewPassword(newPassword, confirmPassword);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await changePassword(newPassword);
      showToast("Password berhasil diperbarui.", "success");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal memperbarui password. Silakan coba lagi.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex min-h-dvh items-center justify-center bg-slate-900/40 px-4 py-8 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
      aria-describedby="change-pw-desc"
    >
      <div className="animate-modal-in w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-danger-bg text-danger-text">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1
              id="change-pw-title"
              className="text-xl font-bold tracking-tight text-ink"
            >
              Wajib Ganti Password
            </h1>
            <p
              id="change-pw-desc"
              className="mt-1 text-sm leading-relaxed text-ink-muted"
            >
              Halo {user?.nama_lengkap ?? "pengguna"}. Anda harus mengganti
              password sebelum dapat mengakses MiniLab.
            </p>
          </div>
        </div>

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
              htmlFor="new-password"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Password Baru
            </label>
            <div className="relative">
              <input
                ref={firstInputRef}
                id="new-password"
                name="new-password"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Minimal 8 karakter (huruf dan angka)"
                disabled={submitting}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink-muted/50 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 disabled:bg-canvas"
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={
                  showNew
                    ? "Sembunyikan password baru"
                    : "Tampilkan password baru"
                }
                className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showNew ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              Gunakan kombinasi huruf dan angka, minimal 8 karakter, dan berbeda
              dari password lama.
            </p>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Konfirmasi Password Baru
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                name="confirm-password"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Ulangi password baru"
                disabled={submitting}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-ink-muted/50 focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 disabled:bg-canvas"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm
                    ? "Sembunyikan konfirmasi password"
                    : "Tampilkan konfirmasi password"
                }
                className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={logout}
              disabled={submitting}
              className="sm:w-auto"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={submitting}
              className="sm:w-auto"
            >
              {submitting ? "Menyimpan..." : "Simpan & Masuk"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
