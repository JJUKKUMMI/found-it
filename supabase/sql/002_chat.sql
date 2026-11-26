-- =====================================================================
-- Found It. 1:1 채팅 (Supabase Realtime)
--
-- 실행: Supabase 관리 화면 → SQL Editor → 이 파일 전체를 붙여 넣고 Run
-- 다시 실행해도 오류 없이 덮어쓰도록 작성함 (표 데이터는 유지)
-- 먼저 실행할 파일: 000_profiles.sql, 001_posts.sql
--
-- 근거: Figma 08_Chat (대화 목록 + 대화창 + 읽음 표시)
--   - 게시물 1개당 문의자별 채팅방 1개 (작성자 ↔ 문의자 1:1)
--   - 대화 참여자 두 명만 방·메시지를 볼 수 있음
--   - 게시물은 논리 삭제라 채팅 기록이 남음
--   - 삭제된 글에 새 방은 만들 수 없지만, 이미 있던 방에서는 대화를 계속할 수 있음
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 채팅방 표
--   owner_id    : 게시물 작성자 (서버가 posts.author_id로 채움)
--   inquirer_id : 채팅을 시작한 사람 (서버가 auth.uid()로 채움)
--   *_last_read_at : 각자 마지막으로 읽은 시각 (읽음 표시·안 읽은 수 계산용)
--   *_left_at      : 각자 '나가기'를 누른 시각. 그 뒤로 새 메시지가 없으면 내 대화 목록에서 숨김
-- ---------------------------------------------------------------------
create table if not exists public.chat_rooms (
  id                    bigint generated always as identity primary key,
  post_id               bigint not null references public.posts (id),
  owner_id              uuid not null references public.profiles (id),
  inquirer_id           uuid not null default auth.uid() references public.profiles (id),
  created_at            timestamptz not null default now(),
  last_message_at       timestamptz,
  owner_last_read_at    timestamptz,
  inquirer_last_read_at timestamptz,
  owner_left_at         timestamptz,
  inquirer_left_at      timestamptz,

  constraint chat_rooms_post_inquirer_unique unique (post_id, inquirer_id),
  constraint chat_rooms_not_self check (owner_id <> inquirer_id)
);

create index if not exists chat_rooms_owner_idx    on public.chat_rooms (owner_id);
create index if not exists chat_rooms_inquirer_idx on public.chat_rooms (inquirer_id);

-- 나가기 기능 추가 전에 만든 표에도 칸 추가
alter table public.chat_rooms add column if not exists owner_left_at    timestamptz;
alter table public.chat_rooms add column if not exists inquirer_left_at timestamptz;


-- ---------------------------------------------------------------------
-- 2. 메시지 표
-- ---------------------------------------------------------------------
create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  room_id    bigint not null references public.chat_rooms (id),
  sender_id  uuid not null default auth.uid() references public.profiles (id),
  content    text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_room_idx on public.chat_messages (room_id, created_at);


-- ---------------------------------------------------------------------
-- 3. 자동 값 채우기 규칙
-- ---------------------------------------------------------------------

-- 방 만들 때: 참여자는 화면에서 보낸 값을 믿지 않고 서버에서 정함
--   security definer: 삭제된 글은 RLS 때문에 작성자만 보이므로, 상태 확인을 위해 권한을 올려 조회
create or replace function public.chat_rooms_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_author uuid;
  post_status text;
begin
  select author_id, status into post_author, post_status
  from public.posts
  where id = new.post_id;

  if post_author is null then
    raise exception '게시물을 찾을 수 없습니다.';
  end if;
  if post_status = 'deleted' then
    raise exception '삭제된 게시물에는 채팅을 시작할 수 없습니다.';
  end if;

  new.inquirer_id := coalesce(auth.uid(), new.inquirer_id); -- SQL Editor에서 직접 넣을 때는 auth.uid()가 없음
  new.owner_id    := post_author;

  if new.owner_id = new.inquirer_id then
    raise exception '본인 게시물에는 채팅을 시작할 수 없습니다.';
  end if;

  new.created_at            := now();
  new.last_message_at       := null;
  new.owner_last_read_at    := null;
  new.inquirer_last_read_at := null;
  new.owner_left_at         := null;
  new.inquirer_left_at      := null;
  return new;
end;
$$;

drop trigger if exists chat_rooms_before_insert on public.chat_rooms;
create trigger chat_rooms_before_insert
  before insert on public.chat_rooms
  for each row execute function public.chat_rooms_before_insert();


-- 메시지 보낼 때: 보낸 사람·시각은 서버에서 정함
--   게시물이 삭제돼도 이미 열린 방에서는 대화를 이어갈 수 있음 (물건 전달 마무리 등, 팀 결정)
create or replace function public.chat_messages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.sender_id  := coalesce(auth.uid(), new.sender_id);
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists chat_messages_before_insert on public.chat_messages;
create trigger chat_messages_before_insert
  before insert on public.chat_messages
  for each row execute function public.chat_messages_before_insert();


-- 메시지 보낸 뒤: 방의 마지막 메시지 시각 갱신 + 보낸 사람은 읽은 것으로 처리
--   이 UPDATE가 Realtime으로 전달되어 대화 목록이 새로 고쳐짐
create or replace function public.chat_messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.chat_rooms
  set last_message_at       = new.created_at,
      owner_last_read_at    = case when owner_id    = new.sender_id then new.created_at else owner_last_read_at end,
      inquirer_last_read_at = case when inquirer_id = new.sender_id then new.created_at else inquirer_last_read_at end
  where id = new.room_id;
  return null;
end;
$$;

drop trigger if exists chat_messages_after_insert on public.chat_messages;
create trigger chat_messages_after_insert
  after insert on public.chat_messages
  for each row execute function public.chat_messages_after_insert();


-- ---------------------------------------------------------------------
-- 4. 접근 규칙 (RLS)
--   - 방·메시지 조회: 참여자 두 명만 (비회원 불가)
--   - 방 만들기: 로그인한 회원이 본인 이름으로만
--   - 메시지 보내기: 그 방 참여자가 본인 이름으로만
--   - 수정·삭제(UPDATE/DELETE) 권한은 주지 않음 → 기록 보존. 읽음 처리는 아래 함수로만
-- ---------------------------------------------------------------------
alter table public.chat_rooms    enable row level security;
alter table public.chat_messages enable row level security;

grant select, insert on public.chat_rooms    to authenticated;
grant select, insert on public.chat_messages to authenticated;
grant usage on sequence public.chat_rooms_id_seq    to authenticated;
grant usage on sequence public.chat_messages_id_seq to authenticated;

drop policy if exists chat_rooms_select on public.chat_rooms;
create policy chat_rooms_select on public.chat_rooms
  for select to authenticated
  using (auth.uid() in (owner_id, inquirer_id));

drop policy if exists chat_rooms_insert on public.chat_rooms;
create policy chat_rooms_insert on public.chat_rooms
  for insert to authenticated
  with check (inquirer_id = auth.uid());

drop policy if exists chat_messages_select on public.chat_messages;
create policy chat_messages_select on public.chat_messages
  for select to authenticated
  using (exists (
    select 1 from public.chat_rooms r
    where r.id = room_id and auth.uid() in (r.owner_id, r.inquirer_id)
  ));

drop policy if exists chat_messages_insert on public.chat_messages;
create policy chat_messages_insert on public.chat_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.chat_rooms r
      where r.id = room_id and auth.uid() in (r.owner_id, r.inquirer_id)
    )
  );


-- ---------------------------------------------------------------------
-- 5. 읽음 처리
--   사용 예: supabase.rpc('mark_room_read', { p_room_id: 3 })
--   내 쪽 마지막 읽은 시각만 지금으로 바꿈 (참여자가 아니면 아무 일도 없음)
-- ---------------------------------------------------------------------
create or replace function public.mark_room_read(p_room_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.chat_rooms
  set owner_last_read_at    = case when owner_id    = auth.uid() then now() else owner_last_read_at end,
      inquirer_last_read_at = case when inquirer_id = auth.uid() then now() else inquirer_last_read_at end
  where id = p_room_id
    and auth.uid() in (owner_id, inquirer_id);
$$;

revoke execute on function public.mark_room_read(bigint) from public, anon;
grant execute on function public.mark_room_read(bigint) to authenticated;


-- ---------------------------------------------------------------------
-- 5-1. 나가기 / 다시 들어오기
--   나가기: 내 쪽 *_left_at = 지금 (+ 읽음 처리). 방·메시지는 지우지 않음
--           상대가 그 뒤에 메시지를 보내면 last_message_at이 더 최근이 되어 목록에 다시 보임
--   다시 들어오기: 게시물 상세에서 '채팅하기'로 같은 방을 다시 열 때 내 쪽 *_left_at을 비움
--   사용 예: supabase.rpc('leave_chat_room', { p_room_id: 3 })
-- ---------------------------------------------------------------------
create or replace function public.leave_chat_room(p_room_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.chat_rooms
  set owner_left_at         = case when owner_id    = auth.uid() then now() else owner_left_at end,
      inquirer_left_at      = case when inquirer_id = auth.uid() then now() else inquirer_left_at end,
      owner_last_read_at    = case when owner_id    = auth.uid() then now() else owner_last_read_at end,
      inquirer_last_read_at = case when inquirer_id = auth.uid() then now() else inquirer_last_read_at end
  where id = p_room_id
    and auth.uid() in (owner_id, inquirer_id);
$$;

create or replace function public.rejoin_chat_room(p_room_id bigint)
returns void
language sql
security definer
set search_path = public
as $$
  update public.chat_rooms
  set owner_left_at    = case when owner_id    = auth.uid() then null else owner_left_at end,
      inquirer_left_at = case when inquirer_id = auth.uid() then null else inquirer_left_at end
  where id = p_room_id
    and auth.uid() in (owner_id, inquirer_id);
$$;

revoke execute on function public.leave_chat_room(bigint)  from public, anon;
revoke execute on function public.rejoin_chat_room(bigint) from public, anon;
grant execute on function public.leave_chat_room(bigint)  to authenticated;
grant execute on function public.rejoin_chat_room(bigint) to authenticated;


-- ---------------------------------------------------------------------
-- 6. 대화 목록 (내가 참여한 방 + 게시물·상대·마지막 메시지·안 읽은 수)
--   사용 예: supabase.from('my_chat_rooms').select('*')
--   삭제된 게시물은 RLS 때문에 작성자에게만 보이므로 left join (post_title이 null이면 삭제된 글)
-- ---------------------------------------------------------------------
create or replace view public.my_chat_rooms
with (security_invoker = true)
as
select
  r.id,
  r.post_id,
  p.title  as post_title,
  p.type   as post_type,
  p.status as post_status,
  case when r.owner_id = auth.uid() then 'owner' else 'inquirer' end                  as my_role,
  case when r.owner_id = auth.uid() then r.inquirer_id else r.owner_id end             as partner_id,
  partner.nickname                                                                    as partner_nickname,
  case when r.owner_id = auth.uid() then r.inquirer_last_read_at else r.owner_last_read_at end as partner_last_read_at,
  r.created_at,
  r.last_message_at,
  last_msg.content as last_message,
  coalesce(unread.count, 0)::int as unread_count
from public.chat_rooms r
left join public.posts p on p.id = r.post_id
left join public.profiles partner
  on partner.id = case when r.owner_id = auth.uid() then r.inquirer_id else r.owner_id end
left join lateral (
  select m.content
  from public.chat_messages m
  where m.room_id = r.id
  order by m.created_at desc, m.id desc
  limit 1
) last_msg on true
left join lateral (
  select count(*) as count
  from public.chat_messages m
  where m.room_id = r.id
    and m.sender_id <> auth.uid()
    and m.created_at > coalesce(
      case when r.owner_id = auth.uid() then r.owner_last_read_at else r.inquirer_last_read_at end,
      '-infinity'::timestamptz
    )
) unread on true
-- 내가 나간 방은 그 뒤로 새 메시지가 올 때까지 숨김
where (case when r.owner_id = auth.uid() then r.owner_left_at else r.inquirer_left_at end) is null
   or r.last_message_at > (case when r.owner_id = auth.uid() then r.owner_left_at else r.inquirer_left_at end);

grant select on public.my_chat_rooms to authenticated;


-- ---------------------------------------------------------------------
-- 7. Realtime 켜기
--   새 메시지(INSERT)·방 변경(UPDATE: 마지막 메시지, 읽음)을 화면에 바로 전달
--   Realtime도 위 RLS를 따르므로 참여자에게만 전달됨
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_rooms'
  ) then
    alter publication supabase_realtime add table public.chat_rooms;
  end if;
end;
$$;
