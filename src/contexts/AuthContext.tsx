import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as auth from '../lib/auth';
import type { User } from '../types/user';

interface AuthContextValue {
  user: User | null;
  /** 저장된 로그인 세션을 확인하는 중 (새로고침 직후) */
  loading: boolean;
  login: (id: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** 로그인 상태를 앱 전체에 공유 (헤더 버튼, 회원 전용 화면 등) */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    auth
      .getCurrentUser()
      .then((u) => !cancelled && setUser(u))
      .finally(() => !cancelled && setLoading(false));

    const unsubscribe = auth.onSignedOut(() => setUser(null));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (id: string, password: string) => {
    const loggedIn = await auth.signIn(id, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    await auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** 사용 예: const { user, logout } = useAuth(); */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 사용할 수 있어요.');
  return ctx;
}
