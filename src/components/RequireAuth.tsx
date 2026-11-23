import { useEffect, useRef, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * 회원 전용 화면 보호 (FR-AUTH-04)
 * 비회원이면 안내 후 로그인 화면으로 보내고, 로그인하면 원래 화면으로 돌아온다.
 *
 * 사용 예 (App.tsx):
 *   <Route path="/found/new" element={<RequireAuth><FoundRegisterPage /></RequireAuth>} />
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const alerted = useRef(false);

  useEffect(() => {
    if (!loading && !user && !alerted.current) {
      alerted.current = true; // StrictMode에서 두 번 뜨지 않도록
      alert('로그인이 필요한 서비스입니다.');
    }
  }, [loading, user]);

  if (loading) return null; // 새로고침 직후 세션 확인 전에는 아무것도 그리지 않음
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <>{children}</>;
}
