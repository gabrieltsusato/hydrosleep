import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AUTH_EXPIRED_EVENT, authApi } from '../lib/api';
import { tokenStorage, userStorage } from '../lib/storage';
import type { AuthResponse, PublicUser, RegisterInput } from '../lib/types';

interface AuthState {
  user: PublicUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
  /** Sincroniza o perfil atualizado (ex.: após PATCH /me) com o estado e o storage. */
  updateUser: (user: PublicUser) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(() =>
    tokenStorage.get() ? userStorage.get() : null,
  );

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const persist = useCallback((res: AuthResponse) => {
    tokenStorage.set(res.token);
    userStorage.set(res.user);
    setUser(res.user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => persist(await authApi.login(email, password)),
    [persist],
  );
  const register = useCallback(
    async (input: RegisterInput) => persist(await authApi.register(input)),
    [persist],
  );
  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const updateUser = useCallback((u: PublicUser) => {
    userStorage.set(u);
    setUser(u);
  }, []);

  const value = useMemo(
    () => ({ user, login, register, logout, updateUser }),
    [user, login, register, logout, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
