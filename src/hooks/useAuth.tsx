import {
  createContext,
  useCallback,
  useContext,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { authenticateUser, updateUserPassword } from "../lib/auth";
import type { AuthUser } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  changePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: FC<{ children: ReactNode }> = ({ children }) => {
  // Keep session in memory only; never persist password or hash to web storage.
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = useCallback(async (username: string, password: string) => {
    const authenticated = await authenticateUser(username, password);
    setUser(authenticated);
    return authenticated;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const changePassword = useCallback(
    async (newPassword: string) => {
      if (!user) {
        throw new Error("Sesi pengguna tidak ditemukan.");
      }
      await updateUserPassword(user.id, newPassword);
      setUser((prev) => (prev ? { ...prev, wajib_ganti_pw: false } : null));
    },
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, login, logout, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
