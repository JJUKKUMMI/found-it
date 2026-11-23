-- =====================================================================
-- Found It. 회원 프로필 (아이디·닉네임)
--
-- 실행: Supabase 관리 화면 → SQL Editor → 이 파일 전체를 붙여 넣고 Run
-- 다시 실행해도 오류 없이 덮어쓰도록 작성함 (표 데이터는 유지)
-- ※ 2026-11-23 관리 화면에서 이미 실행함. 기록·재구축용
--
-- 근거: FR-AUTH-01 (아이디·비밀번호·닉네임 가입, 아이디·닉네임 중복 차단)
--
-- 사전 설정 (관리 화면)
--   Authentication → Sign In / Providers → Email → Confirm email 끄기
--   (아이디를 '아이디@foundit.local' 내부용 이메일로 바꿔 가입하므로 인증 메일을 받을 수 없음)
--
-- 비밀번호는 이 표가 아니라 Supabase Auth(auth.users)에 해시로 저장됨 (NFR-SEC-01)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 프로필 표
--   id       : auth.users.id (게시물 author_id 등과 연결되는 값, 화면에서는 user.uid)
--   login_id : 사용자가 입력한 아이디 (화면에서는 user.id)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  login_id   text not null unique,
  nickname   text not null unique,
  created_at timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- 2. 접근 권한
--   - 닉네임은 게시물·채팅에 보이므로 누구나 조회 가능 (가입 화면 중복 검사에도 사용)
--   - 추가·수정은 아직 없음 (추가는 아래 트리거가 처리)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;

-- 표 접근 권한 (없으면 'permission denied for table profiles')
grant select on public.profiles to anon, authenticated;

drop policy if exists "profiles are viewable by everyone" on public.profiles;
create policy "profiles are viewable by everyone"
  on public.profiles for select using (true);


-- ---------------------------------------------------------------------
-- 3. 가입 시 프로필 자동 생성
--   화면에서 supabase.auth.signUp(options.data = { login_id, nickname })로 넘긴 값을 저장
--   닉네임이 중복이면 unique 위반으로 가입 자체가 실패함 ('Database error saving new user')
--   ※ 관리 화면에서 사용자를 직접 추가하면 login_id·nickname이 없어 실패하므로 가입 화면을 이용할 것
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, login_id, nickname)
  values (new.id, new.raw_user_meta_data->>'login_id', new.raw_user_meta_data->>'nickname');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
