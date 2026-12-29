import { useEffect, useState, type FC, type ReactNode } from "react";
import {
  BarChart3,
  Box,
  Calendar,
  FileText,
  Home,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import type { PageKey, UserRole } from "../types";
import BrandMark from "./common/BrandMark";
import StatusBadge from "./common/StatusBadge";

interface NavItem {
  key: PageKey;
  label: string;
  icon: FC<{ className?: string; "aria-hidden"?: boolean }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: Home,
    roles: ["admin", "petugas", "anggota"],
  },
  {
    key: "alat",
    label: "Data Alat",
    icon: Box,
    roles: ["admin", "petugas"],
  },
  {
    key: "anggota",
    label: "Data Anggota",
    icon: Users,
    roles: ["admin", "petugas"],
  },
  {
    key: "jadwal",
    label: "Jadwal Kunjungan",
    icon: Calendar,
    roles: ["admin", "petugas", "anggota"],
  },
  {
    key: "peminjaman",
    label: "Peminjaman",
    icon: FileText,
    roles: ["admin", "petugas", "anggota"],
  },
  {
    key: "laporan",
    label: "Laporan",
    icon: BarChart3,
    roles: ["admin", "petugas"],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  petugas: "Petugas",
  anggota: "Anggota",
};

const PAGE_TITLES: Record<PageKey, string> = {
  dashboard: "Dashboard",
  alat: "Data Alat",
  anggota: "Data Anggota",
  jadwal: "Jadwal Kunjungan",
  peminjaman: "Peminjaman & Pengembalian",
  laporan: "Laporan Peminjaman",
};

interface AppLayoutProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  children: ReactNode;
}

const AppLayout: FC<AppLayoutProps> = ({
  activePage,
  onNavigate,
  children,
}) => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user.role),
  );

  const initials = user.nama_lengkap
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const handleSelectPage = (page: PageKey) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    showToast("Anda telah keluar dari MiniLab.", "info");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <BrandMark compact />
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu navigasi"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-ink-muted hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 space-y-1 p-3">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelectPage(item.key)}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isActive
                  ? "bg-accent-soft font-semibold text-accent before:absolute before:top-2 before:bottom-2 before:left-0 before:w-[3px] before:rounded-r-full before:bg-accent"
                  : "font-medium text-ink hover:bg-surface-hover"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden={true} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-line p-3">
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-danger-text transition-colors hover:bg-danger-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-slate-900/40 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <aside className="h-dvh w-64 max-w-[82vw] border-r border-line bg-surface shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-surface">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2.5 text-sm font-medium text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">Menu</span>
              </button>
              <h1 className="truncate text-lg font-bold tracking-tight text-ink sm:text-xl">
                {PAGE_TITLES[activePage]}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
              <StatusBadge variant="role" label={ROLE_LABELS[user.role]} />
              <div className="flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent"
                >
                  {initials || "U"}
                </div>
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[160px] truncate text-sm font-semibold leading-tight text-ink">
                    {user.nama_lengkap}
                  </p>
                  <p className="max-w-[160px] truncate text-xs text-ink-muted">
                    @{user.username}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
