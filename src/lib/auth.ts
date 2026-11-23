/**
 * 인증 API
 *
 * 지금은 백엔드(Supabase) 연결 전이라 브라우저 저장소로 흉내만 낸다.
 * Supabase 연결 시 이 파일의 함수 내부만 바꾸면 되도록 화면에서는 이 함수들만 사용한다.
 *
 * ⚠️ 임시 구현은 비밀번호를 localStorage에 평문 저장한다. 테스트 전용이며
 *    실제 서비스에서는 Supabase Auth(해시 저장)로 교체해야 한다. (NFR-SEC-01)
 */
import type { SignupInput, User } from '../types/user';

export const ID_PATTERN = /^[a-z0-9]{4,20}$/;
export const PASSWORD_MIN_LENGTH = 6; // Supabase Auth 기본 최소 길이
export const NICKNAME_MAX_LENGTH = 12;

const USERS_KEY = 'foundItUsers';
const SESSION_KEY = 'foundItSession';

interface StoredUser extends User {
  password: string;
}

const seedUsers: StoredUser[] = [{ id: 'test1234', password: 'test1234', nickname: '테스트' }];

export class AuthError extends Error {}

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

function writeUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/** 네트워크 지연 흉내 */
const delay = (ms = 200) => new Promise((r) => setTimeout(r, ms));

export async function isIdTaken(id: string): Promise<boolean> {
  await delay();
  return readUsers().some((u) => u.id === id);
}

export async function isNicknameTaken(nickname: string): Promise<boolean> {
  await delay();
  return readUsers().some((u) => u.nickname === nickname);
}

/** 회원가입. 가입만 하고 로그인 상태로 만들지는 않는다 (가입 후 로그인 화면 이동) */
export async function signUp({ id, password, nickname }: SignupInput): Promise<void> {
  await delay();
  const users = readUsers();
  if (users.some((u) => u.id === id)) throw new AuthError('중복된 아이디입니다.');
  if (users.some((u) => u.nickname === nickname)) throw new AuthError('중복된 닉네임입니다.');
  writeUsers([...users, { id, password, nickname }]);
}

export async function signIn(id: string, password: string): Promise<User> {
  await delay();
  const found = readUsers().find((u) => u.id === id && u.password === password);
  if (!found) throw new AuthError('아이디 또는 비밀번호가 일치하지 않습니다.');

  const user: User = { id: found.id, nickname: found.nickname };
  // sessionStorage: 브라우저(탭)를 닫으면 로그아웃 (FR-AUTH-03, 방식은 팀 확정 후 조정)
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export async function signOut(): Promise<void> {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser(): User | null {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    return saved ? (JSON.parse(saved) as User) : null;
  } catch {
    return null;
  }
}
