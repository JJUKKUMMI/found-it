import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AuthError } from '../lib/auth';
import './AuthPage.css';

interface LoginLocationState {
  from?: Location; // RequireAuth가 넘겨주는 원래 가려던 화면
  signedUp?: boolean; // 회원가입 직후 진입
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const state = (useLocation().state ?? {}) as LoginLocationState;
  const redirectTo = state.from ? `${state.from.pathname}${state.from.search}` : '/';

  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 이미 로그인한 상태로 들어오면 바로 이동
  if (user && !submitting) return <Navigate to={redirectTo} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !password) {
      setError('아이디와 비밀번호를 모두 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      await login(id.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof AuthError ? err.message : '서버와 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.');
      if (!(err instanceof AuthError)) console.error(err);
      setSubmitting(false);
    }
  };

  const clearError = () => error && setError('');

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1 className="auth-card__logo">Found It.</h1>
          <p className="auth-card__desc">로그인하고 분실물 서비스를 이용해 보세요.</p>
        </div>

        {state.signedUp && !error && (
          <p role="status" className="auth-card__notice">
            회원가입이 완료되었어요. 로그인해 주세요.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="auth-field">
            <label htmlFor="loginId" className="auth-field__label">
              아이디
            </label>
            <input
              id="loginId"
              className="auth-field__input"
              placeholder="아이디를 입력해 주세요."
              autoComplete="username"
              autoFocus
              value={id}
              aria-invalid={!!error}
              onChange={(e) => {
                setId(e.target.value);
                clearError();
              }}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="loginPassword" className="auth-field__label">
              비밀번호
            </label>
            <input
              id="loginPassword"
              type="password"
              className="auth-field__input"
              placeholder="비밀번호를 입력해 주세요."
              autoComplete="current-password"
              value={password}
              aria-invalid={!!error}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError();
              }}
            />
            {error && (
              <p role="alert" className="auth-field__error">
                {error}
              </p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="auth-form__submit">
            {submitting ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <p className="auth-card__footer">
          아직 계정이 없으신가요?
          <Link to="/signup" state={state.from ? { from: state.from } : undefined}>
            회원가입
          </Link>
        </p>
      </div>
    </main>
  );
}
