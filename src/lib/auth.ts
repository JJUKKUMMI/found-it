/**
 * 인증 API
 *
 * - .env에 Supabase 키가 있으면 Supabase Auth 사용
 * - 키가 없으면 브라우저 저장소로 흉내내는 임시 모드 (키를 아직 못 받은 팀원도 실행 가능)
 *
 * Supabase Auth는 이메일 기반이라, 아이디를 `아이디@foundit.local` 형태의 내부용 이메일로 바꿔 가입시킨다.
 * (Confirm email 설정을 꺼 두었으므로 실제 메일은 발송되지 않음)
 * 아이디·닉네임은 가입 시 public.profiles 테이블에 트리거로 저장된다.
 */
import type { User as SupabaseUser } from '@supabase/supabase-js';
import type { SignupInput, User } from '../types/user';
import { supabase } from './supabase';

export const ID_PATTERN = /^[a-z0-9]{4,20}$/;
export const PASSWORD_MIN_LENGTH = 6; // Supabase Auth 기본 최소 길이
export const NICKNAME_MAX_LENGTH = 12;

export const isSupabaseMode = supabase !== null;

export class AuthError extends Error {}

const MSG_INVALID_LOGIN = '아이디 또는 비밀번호가 일치하지 않습니다.';
const MSG_ID_TAKEN = '이미 사용 중인 아이디입니다.';
const MSG_NICKNAME_TAKEN = '이미 사용 중인 닉네임입니다.';

const toEmail = (id: string) => `${id}@foundit.local`;

/* ================================================================
 * Supabase 모드
 * ================================================================ */

function toUser(u: SupabaseUser): User {
  const meta = u.user_metadata ?? {};
  return { uid: u.id, id: String(meta.login_id ?? ''), nickname: String(meta.nickname ?? '') };
}

/**
 * 프로필(profiles 행)이 있는지 확인
 * DB 초기화로 profiles만 비워지고 로그인 계정(auth.users)은 남은 경우를 걸러낸다
 * (프로필이 없으면 게시물·채팅에서 외래키 오류가 남)
 * @returns true 있음 / false 없음 / null 확인 실패(네트워크 등)
 */
async function hasProfile(uid: string): Promise<boolean | null> {
  const { data, error } = await supabase!.from('profiles').select('id').eq('id', uid).maybeSingle();
  if (error) return null;
  return data !== null;
}

const MSG_NO_PROFILE = '계정 정보를 찾을 수 없어요. 다시 회원가입해 주세요.';

async function isTakenInProfiles(column: 'login_id' | 'nickname', value: string) {
  const { count, error } = await supabase!.from('profiles').select('id', { count: 'exact', head: true }).eq(column, value);
  if (error) throw error;
  return (count ?? 0) > 0;
}

const supabaseApi = {
  isIdTaken: (id: string) => isTakenInProfiles('login_id', id),
  isNicknameTaken: (nickname: string) => isTakenInProfiles('nickname', nickname),

  async signUp({ id, password, nickname }: SignupInput) {
    const { error } = await supabase!.auth.signUp({
      email: toEmail(id),
      password,
      options: { data: { login_id: id, nickname } },
    });
    if (error) {
      if (error.code === 'user_already_exists') throw new AuthError(MSG_ID_TAKEN);
      if (error.code === 'weak_password') throw new AuthError(`비밀번호는 ${PASSWORD_MIN_LENGTH}자 이상 입력해 주세요.`);
      // 트리거에서 닉네임 unique 위반 시 'Database error saving new user'
      if (error.message.includes('Database error')) throw new AuthError(MSG_NICKNAME_TAKEN);
      throw error;
    }
    // 이메일 인증을 꺼 두면 가입과 동시에 로그인되므로, 명세대로 로그인 화면에서 다시 로그인하게 한다
    await supabase!.auth.signOut();
  },

  async signIn(id: string, password: string) {
    const { data, error } = await supabase!.auth.signInWithPassword({ email: toEmail(id), password });
    if (error) {
      if (error.code === 'invalid_credentials') throw new AuthError(MSG_INVALID_LOGIN);
      throw error;
    }
    if ((await hasProfile(data.user.id)) === false) {
      await supabase!.auth.signOut({ scope: 'local' });
      throw new AuthError(MSG_NO_PROFILE);
    }
    return toUser(data.user);
  },

  async signOut() {
    await supabase!.auth.signOut();
  },

  async getCurrentUser() {
    const { data } = await supabase!.auth.getSession();
    if (!data.session) return null;

    // 1. 저장된 로그인이 아직 있는 계정인지 서버에 확인
    //    (getSession은 브라우저 저장값만 봐서, 계정이 지워져도 토큰 만료(약 1시간)까지 통과됨)
    const { data: checked, error } = await supabase!.auth.getUser();
    if (error && (error.status === 401 || error.status === 403 || error.code === 'user_not_found')) {
      await supabase!.auth.signOut({ scope: 'local' });
      return null;
    }
    // 인터넷이 잠깐 끊긴 경우 등은 저장된 정보로 그대로 진행
    const user = checked.user ?? data.session.user;

    // 2. 로그인 계정은 있는데 프로필이 없는 경우 (profiles만 초기화된 경우)
    if ((await hasProfile(user.id)) === false) {
      await supabase!.auth.signOut({ scope: 'local' });
      return null;
    }
    return toUser(user);
  },

  /** 토큰 만료 등으로 세션이 끊겼을 때 알림 */
  onSignedOut(callback: () => void) {
    const { data } = supabase!.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') callback();
    });
    return () => data.subscription.unsubscribe();
  },
};

/* ================================================================
 * 임시 모드 (브라우저 저장소)
 * ⚠️ 비밀번호를 localStorage에 평문 저장한다. 테스트 전용 (NFR-SEC-01 미충족)
 * ================================================================ */

const USERS_KEY = 'foundItUsers';
const SESSION_KEY = 'foundItSession';

interface StoredUser {
  id: string;
  password: string;
  nickname: string;
}

const seedUsers: StoredUser[] = [{ id: 'test1234', password: 'test1234', nickname: '테스트' }];

function readUsers(): StoredUser[] {
  try {
    const saved = localStorage.getItem(USERS_KEY);
    if (saved) return JSON.parse(saved) as StoredUser[];
  } catch {
    /* 저장값이 깨졌으면 초기화 */
  }
  localStorage.setItem(USERS_KEY, JSON.stringify(seedUsers));
  return seedUsers;
}

/** 네트워크 지연 흉내 */
const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

const localApi = {
  async isIdTaken(id: string) {
    await delay();
    return readUsers().some((u) => u.id === id);
  },

  async isNicknameTaken(nickname: string) {
    await delay();
    return readUsers().some((u) => u.nickname === nickname);
  },

  async signUp({ id, password, nickname }: SignupInput) {
    await delay();
    const users = readUsers();
    if (users.some((u) => u.id === id)) throw new AuthError(MSG_ID_TAKEN);
    if (users.some((u) => u.nickname === nickname)) throw new AuthError(MSG_NICKNAME_TAKEN);
    localStorage.setItem(USERS_KEY, JSON.stringify([...users, { id, password, nickname }]));
  },

  async signIn(id: string, password: string) {
    await delay();
    const found = readUsers().find((u) => u.id === id && u.password === password);
    if (!found) throw new AuthError(MSG_INVALID_LOGIN);
    const user: User = { uid: found.id, id: found.id, nickname: found.nickname };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },

  async signOut() {
    sessionStorage.removeItem(SESSION_KEY);
  },

  async getCurrentUser() {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? (JSON.parse(saved) as User) : null;
    } catch {
      return null;
    }
  },

  onSignedOut(_callback: () => void) {
    return () => {};
  },
};

/* ================================================================
 * 화면에서는 아래 함수만 사용
 * ================================================================ */

const api = isSupabaseMode ? supabaseApi : localApi;

export const isIdTaken: (id: string) => Promise<boolean> = api.isIdTaken;
export const isNicknameTaken: (nickname: string) => Promise<boolean> = api.isNicknameTaken;
/** 회원가입. 가입만 하고 로그인 상태로 만들지는 않는다 (가입 후 로그인 화면 이동) */
export const signUp: (input: SignupInput) => Promise<void> = api.signUp;
export const signIn: (id: string, password: string) => Promise<User> = api.signIn;
export const signOut: () => Promise<void> = api.signOut;
export const getCurrentUser: () => Promise<User | null> = api.getCurrentUser;
export const onSignedOut: (callback: () => void) => () => void = api.onSignedOut;
