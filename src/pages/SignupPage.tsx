import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  AuthError,
  ID_PATTERN,
  NICKNAME_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  isIdTaken,
  isNicknameTaken,
  signUp,
} from '../lib/auth';
import './AuthPage.css';

interface SignupForm {
  id: string;
  password: string;
  passwordConfirm: string;
  nickname: string;
}

type SignupErrors = Partial<Record<keyof SignupForm, string>>;

const initialForm: SignupForm = { id: '', password: '', passwordConfirm: '', nickname: '' };

/** 형식 검사 (중복 검사는 서버 확인이 필요해서 따로) */
function validate(form: SignupForm): SignupErrors {
  const errors: SignupErrors = {};
  const id = form.id.trim();
  const nickname = form.nickname.trim();

  if (!id) errors.id = '아이디를 입력해 주세요.';
  else if (!ID_PATTERN.test(id)) errors.id = '아이디는 영문 소문자·숫자 4~20자로 입력해 주세요.';

  if (!form.password) errors.password = '비밀번호를 입력해 주세요.';
  else if (form.password.length < PASSWORD_MIN_LENGTH)
    errors.password = `비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.`;

  if (!form.passwordConfirm) errors.passwordConfirm = '비밀번호를 한 번 더 입력해 주세요.';
  else if (form.password !== form.passwordConfirm) errors.passwordConfirm = '비밀번호가 일치하지 않습니다.';

  if (!nickname) errors.nickname = '닉네임을 입력해 주세요.';
  else if (nickname.length < 2) errors.nickname = '닉네임은 2자 이상 입력해 주세요.';

  return errors;
}

export default function SignupPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState<SignupForm>(initialForm);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (key: keyof SignupForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  /** 입력칸에서 벗어날 때 해당 칸만 검사 (아이디·닉네임은 중복까지) */
  const checkField = async (key: keyof SignupForm) => {
    const formatError = validate(form)[key];
    if (formatError) {
      // 빈 칸은 제출할 때 알려준다
      if (form[key].trim()) setErrors((prev) => ({ ...prev, [key]: formatError }));
      return;
    }
    try {
      if (key === 'id' && (await isIdTaken(form.id.trim()))) {
        setErrors((prev) => ({ ...prev, id: '이미 사용 중인 아이디입니다.' }));
      }
      if (key === 'nickname' && (await isNicknameTaken(form.nickname.trim()))) {
        setErrors((prev) => ({ ...prev, nickname: '이미 사용 중인 닉네임입니다.' }));
      }
    } catch (err) {
      console.error(err); // 중복 검사 실패는 제출할 때 다시 확인
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const id = form.id.trim();
      const nickname = form.nickname.trim();
      const [idTaken, nicknameTaken] = await Promise.all([isIdTaken(id), isNicknameTaken(nickname)]);
      if (idTaken || nicknameTaken) {
        setErrors({
          id: idTaken ? '이미 사용 중인 아이디입니다.' : undefined,
          nickname: nicknameTaken ? '이미 사용 중인 닉네임입니다.' : undefined,
        });
        return;
      }

      await signUp({ id, password: form.password, nickname });
      // 가입 성공 → 로그인 화면에서 완료 안내 (3.2.1 출력)
      navigate('/login', { replace: true, state: { ...location.state, signedUp: true } });
    } catch (err) {
      if (err instanceof AuthError) alert(err.message);
      else {
        alert('회원가입 중 오류가 발생했습니다. 다시 시도해 주세요.');
        console.error(err);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth-card">
        <div className="auth-card__header">
          <h1 className="auth-card__logo">Found It.</h1>
          <p className="auth-card__desc">회원가입하고 분실물 서비스를 이용해 보세요.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <div className="auth-field">
            <label htmlFor="userId" className="auth-field__label">
              아이디
            </label>
            <input
              id="userId"
              className="auth-field__input"
              placeholder="영문 소문자·숫자 4~20자"
              autoComplete="username"
              autoFocus
              maxLength={20}
              value={form.id}
              aria-invalid={!!errors.id}
              onChange={(e) => update('id', e.target.value)}
              onBlur={() => checkField('id')}
            />
            {errors.id && (
              <p role="alert" className="auth-field__error">
                {errors.id}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="password" className="auth-field__label">
              비밀번호
            </label>
            <input
              id="password"
              type="password"
              className="auth-field__input"
              placeholder={`${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.`}
              autoComplete="new-password"
              value={form.password}
              aria-invalid={!!errors.password}
              onChange={(e) => update('password', e.target.value)}
              onBlur={() => checkField('password')}
            />
            {errors.password && (
              <p role="alert" className="auth-field__error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="passwordConfirm" className="auth-field__label">
              비밀번호 확인
            </label>
            <input
              id="passwordConfirm"
              type="password"
              className="auth-field__input"
              placeholder="비밀번호를 다시 입력해 주세요."
              autoComplete="new-password"
              value={form.passwordConfirm}
              aria-invalid={!!errors.passwordConfirm}
              onChange={(e) => update('passwordConfirm', e.target.value)}
              onBlur={() => checkField('passwordConfirm')}
            />
            {errors.passwordConfirm && (
              <p role="alert" className="auth-field__error">
                {errors.passwordConfirm}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="nickname" className="auth-field__label">
              닉네임
            </label>
            <input
              id="nickname"
              className="auth-field__input"
              placeholder="사용할 닉네임을 입력해 주세요."
              maxLength={NICKNAME_MAX_LENGTH}
              value={form.nickname}
              aria-invalid={!!errors.nickname}
              onChange={(e) => update('nickname', e.target.value)}
              onBlur={() => checkField('nickname')}
            />
            {errors.nickname && (
              <p role="alert" className="auth-field__error">
                {errors.nickname}
              </p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="auth-form__submit">
            {submitting ? '가입 중...' : '회원가입'}
          </button>
        </form>

        <p className="auth-card__footer">
          이미 계정이 있으신가요?
          <Link to="/login" state={location.state}>
            로그인
          </Link>
        </p>
      </div>
    </main>
  );
}
