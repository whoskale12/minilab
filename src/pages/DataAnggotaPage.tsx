import { useCallback, useEffect, useMemo, useState, type FC, type FormEvent } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Search,
  Shuffle,
  UserPlus,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/common/AsyncStates";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import {
  listUsersByRoles,
  registerAnggota,
  resetUserPassword,
} from "../lib/anggota";
import { generateRandomPassword } from "../lib/format";
import type { UserRole, UserSummary } from "../types";

type RoleFilter = "semua" | "anggota" | "petugas";

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  petugas: "Petugas",
  anggota: "Anggota",
};

const DataAnggotaPage: FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "admin";

  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("semua");

  const [registerOpen, setRegisterOpen] = useState(false);
  const [namaLengkap, setNamaLengkap] = useState("");
  const [username, setUsername] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [showInitialPw, setShowInitialPw] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [resetTarget, setResetTarget] = useState<UserSummary | null>(null);
  const [resetting, setResetting] = useState(false);
  const [generatedCredential, setGeneratedCredential] = useState<{
    nama: string;
    username: string;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const roles: UserRole[] = isAdmin ? ["anggota", "petugas"] : ["anggota"];
      const data = await listUsersByRoles(roles);
      setUsers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar anggota.",
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((item) => {
      if (isAdmin && roleFilter !== "semua" && item.role !== roleFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.nama_lengkap.toLowerCase().includes(query) ||
        item.username.toLowerCase().includes(query)
      );
    });
  }, [users, search, roleFilter, isAdmin]);

  const openRegisterModal = () => {
    setNamaLengkap("");
    setUsername("");
    setInitialPassword(generateRandomPassword(10));
    setShowInitialPw(true);
    setFormError(null);
    setRegisterOpen(true);
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    if (!namaLengkap.trim() || !username.trim()) {
      setFormError("Nama lengkap dan username wajib diisi.");
      return;
    }
    if (initialPassword.length < 8) {
      setFormError("Password awal minimal 8 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await registerAnggota({
        nama_lengkap: namaLengkap,
        username,
        initial_password: initialPassword,
      });
      setRegisterOpen(false);
      setGeneratedCredential({
        nama: created.nama_lengkap,
        username: created.username,
        password: initialPassword,
      });
      setCopied(false);
      showToast("Anggota baru berhasil didaftarkan.", "success");
      await loadData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mendaftarkan anggota.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmResetPassword = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const newPassword = generateRandomPassword(12);
      await resetUserPassword(resetTarget.id, newPassword);
      setGeneratedCredential({
        nama: resetTarget.nama_lengkap,
        username: resetTarget.username,
        password: newPassword,
      });
      setCopied(false);
      setResetTarget(null);
      showToast("Password berhasil direset. Bagikan ke pengguna.", "success");
      await loadData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal mereset password.",
        "error",
      );
    } finally {
      setResetting(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!generatedCredential) return;
    try {
      await navigator.clipboard.writeText(generatedCredential.password);
      setCopied(true);
      showToast("Password disalin ke clipboard.", "info");
    } catch {
      showToast("Tidak dapat menyalin otomatis. Salin secara manual.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink-muted">
          {isAdmin
            ? "Daftarkan anggota baru serta kelola reset password akun petugas dan anggota."
            : "Daftarkan mahasiswa atau anggota baru untuk peminjaman alat lab."}
        </p>
        <Button onClick={openRegisterModal} className="shrink-0">
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          Daftarkan Anggota
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau username..."
            aria-label="Cari nama atau username"
            className="min-h-11 w-full rounded-xl border border-line bg-canvas pl-10 pr-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
          />
        </div>

        {isAdmin && (
          <div
            role="group"
            aria-label="Filter peran pengguna"
            className="flex flex-wrap gap-2"
          >
            {(["semua", "anggota", "petugas"] as RoleFilter[]).map((key) => {
              const active = roleFilter === key;
              const label =
                key === "semua"
                  ? "Semua"
                  : key === "anggota"
                    ? "Anggota"
                    : "Petugas";
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRoleFilter(key)}
                  aria-pressed={active}
                  className={`min-h-11 cursor-pointer rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? "bg-accent-soft text-accent"
                      : "bg-canvas text-ink-muted hover:bg-surface-hover hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loading ? (
        <LoadingState message="Memuat daftar pengguna..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredUsers.length === 0 ? (
        <EmptyState
          title={
            users.length === 0
              ? "Belum ada anggota terdaftar"
              : "Tidak ada akun yang cocok"
          }
          description={
            users.length === 0
              ? "Daftarkan anggota pertama agar dapat meminjam alat laboratorium."
              : "Ubah kata kunci pencarian atau pilih filter peran lain."
          }
          action={
            users.length === 0 ? (
              <Button onClick={openRegisterModal}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Daftarkan Anggota
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/70 text-xs font-semibold text-ink-muted">
                  <th className="px-5 py-3.5">Nama Lengkap</th>
                  <th className="px-4 py-3.5">Username</th>
                  <th className="px-4 py-3.5">Peran</th>
                  <th className="px-4 py-3.5">Status Akun</th>
                  {isAdmin && (
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredUsers.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="px-5 py-3.5 font-semibold text-ink">
                      {item.nama_lengkap}
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">
                      @{item.username}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        variant="role"
                        label={ROLE_LABELS[item.role]}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      {item.wajib_ganti_pw ? (
                        <StatusBadge
                          variant="menunggu"
                          label="Wajib Ganti PW"
                        />
                      ) : (
                        <StatusBadge variant="baik" label="Aktif" />
                      )}
                    </td>
                    {isAdmin && (
                      <td className="px-5 py-2.5 text-right">
                        <Button
                          variant="secondary"
                          onClick={() => setResetTarget(item)}
                          className="px-3.5 py-2 text-xs"
                        >
                          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                          Reset Password
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={registerOpen}
        title="Daftarkan Anggota Baru"
        description="Akun baru akan dibuat dengan peran Anggota dan wajib mengganti password saat login pertama."
        onClose={() => !submitting && setRegisterOpen(false)}
      >
        <form onSubmit={handleRegister} noValidate className="space-y-4">
          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-danger-text/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger-text"
            >
              {formError}
            </p>
          )}

          <div>
            <label
              htmlFor="anggota-nama"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Nama Lengkap
            </label>
            <input
              id="anggota-nama"
              type="text"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Masukkan nama lengkap mahasiswa"
              disabled={submitting}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            />
          </div>

          <div>
            <label
              htmlFor="anggota-username"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Username (NIM atau ID)
            </label>
            <input
              id="anggota-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username unik"
              disabled={submitting}
              required
              className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="anggota-password"
                className="text-sm font-medium text-ink"
              >
                Password Awal
              </label>
              <button
                type="button"
                onClick={() => setInitialPassword(generateRandomPassword(10))}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-accent hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Acak
              </button>
            </div>
            <div className="relative">
              <input
                id="anggota-password"
                type={showInitialPw ? "text" : "password"}
                value={initialPassword}
                onChange={(e) => setInitialPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                disabled={submitting}
                required
                className="min-h-11 w-full rounded-xl border border-line bg-surface py-2.5 pl-4 pr-12 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25"
              />
              <button
                type="button"
                onClick={() => setShowInitialPw((prev) => !prev)}
                aria-label={
                  showInitialPw
                    ? "Sembunyikan password awal"
                    : "Tampilkan password awal"
                }
                className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {showInitialPw ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-xs text-ink-muted">
              Password di-hash di backend Rust sebelum disimpan ke Supabase.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              onClick={() => setRegisterOpen(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Daftarkan
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={resetTarget !== null}
        title="Reset Password Pengguna"
        description="Sistem akan membuat password acak baru dan mewajibkan pengguna menggantinya saat login berikutnya."
        onClose={() => !resetting && setResetTarget(null)}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-ink">
          Reset password untuk{" "}
          <span className="font-semibold">{resetTarget?.nama_lengkap}</span> (@
          {resetTarget?.username})?
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => setResetTarget(null)}
            disabled={resetting}
          >
            Batal
          </Button>
          <Button onClick={handleConfirmResetPassword} loading={resetting}>
            Reset Password
          </Button>
        </div>
      </Modal>

      <Modal
        open={generatedCredential !== null}
        title="Kredensial Sementara"
        description="Catat atau salin password ini sekarang. Password hanya ditampilkan satu kali."
        onClose={() => setGeneratedCredential(null)}
        maxWidthClass="max-w-md"
      >
        {generatedCredential && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border border-line bg-canvas p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Nama</span>
                <span className="font-semibold text-ink">
                  {generatedCredential.nama}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Username</span>
                <span className="font-semibold text-ink">
                  @{generatedCredential.username}
                </span>
              </div>
              <div className="border-t border-line pt-2.5">
                <p className="mb-1 text-xs text-ink-muted">
                  Password sementara
                </p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                  <code className="break-all font-mono text-sm font-semibold text-accent">
                    {generatedCredential.password}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    aria-label="Salin password"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-muted hover:bg-accent-soft hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {copied ? (
                      <Check
                        className="h-4 w-4 text-success-text"
                        aria-hidden="true"
                      />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <Button fullWidth onClick={() => setGeneratedCredential(null)}>
              Selesai
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DataAnggotaPage;
