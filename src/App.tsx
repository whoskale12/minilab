import { useCallback, useEffect, useState, type FC } from "react";
import AppLayout from "./components/AppLayout";
import ChangePasswordModal from "./components/ChangePasswordModal";
import Login from "./components/Login";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { useIdleLogout } from "./hooks/useIdleLogout";
import { ToastProvider, useToast } from "./hooks/useToast";
import DashboardPage from "./pages/DashboardPage";
import DataAlatPage from "./pages/DataAlatPage";
import DataAnggotaPage from "./pages/DataAnggotaPage";
import JadwalKunjunganPage from "./pages/JadwalKunjunganPage";
import LaporanPage from "./pages/LaporanPage";
import PeminjamanPage from "./pages/PeminjamanPage";
import type { PageKey, UserRole } from "./types";

const ALLOWED_PAGES: Record<UserRole, PageKey[]> = {
  admin: ["dashboard", "alat", "anggota", "jadwal", "peminjaman", "laporan"],
  petugas: ["dashboard", "alat", "anggota", "jadwal", "peminjaman", "laporan"],
  anggota: ["dashboard", "jadwal", "peminjaman"],
};

const AppContent: FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const [activePage, setActivePage] = useState<PageKey>("dashboard");

  const handleIdleLogout = useCallback(() => {
    logout();
    setActivePage("dashboard");
    showToast(
      "Sesi habis karena tidak ada aktivitas selama 10 menit. Silakan masuk kembali.",
      "info",
    );
  }, [logout, showToast]);

  useIdleLogout(user !== null, handleIdleLogout);

  useEffect(() => {
    if (!user) {
      setActivePage("dashboard");
      return;
    }
    if (!ALLOWED_PAGES[user.role].includes(activePage)) {
      setActivePage("dashboard");
    }
  }, [user, activePage]);

  if (!user) {
    return <Login />;
  }

  if (user.wajib_ganti_pw) {
    return (
      <main className="min-h-dvh bg-canvas">
        <ChangePasswordModal />
      </main>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case "alat":
        return <DataAlatPage />;
      case "anggota":
        return <DataAnggotaPage />;
      case "jadwal":
        return <JadwalKunjunganPage />;
      case "peminjaman":
        return <PeminjamanPage />;
      case "laporan":
        return <LaporanPage />;
      case "dashboard":
      default:
        return <DashboardPage onNavigate={setActivePage} />;
    }
  };

  return (
    <AppLayout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </AppLayout>
  );
};

const App: FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
