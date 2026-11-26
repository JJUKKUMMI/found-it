-- =====================================================================
-- Found It. 게시물(Lost/Found) 저장 구조
--
-- 실행: Supabase 관리 화면 → SQL Editor → 이 파일 전체를 붙여 넣고 Run
-- 다시 실행해도 오류 없이 덮어쓰도록 작성함 (표 데이터는 유지)
--
-- 근거: docs/requirements.md
--   FR-POST-01~09, FR-MAP-03, 3.4 입력·상태 정책 (필수값, 상태 전이, Found 30일 만료)
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. 게시물 표
-- ---------------------------------------------------------------------
create table if not exists public.posts (
  id            bigint generated always as identity primary key,
  author_id     uuid not null default auth.uid() references auth.users (id),
  type          text not null check (type in ('lost', 'found')),

  -- 공통 필수: 제목·물품명·카테고리·설명 (FR-POST-08)
  title         text not null check (char_length(title) between 1 and 50),
  item_name     text not null check (char_length(item_name) >= 1),
  category      text not null constraint posts_category_check
                check (category in ('지갑/카드', '전자기기/이어폰', '충전기/보조배터리', '의류/잡화', '우산/양산', '열쇠/키링',
                                    '가방/파우치', '도서/학용품', '텀블러/생활용품', '기타')),
  category_etc  text check (char_length(category_etc) <= 20), -- '기타'일 때 직접 입력
  description   text not null check (char_length(description) between 1 and 1000),

  -- 선택: 분실/습득 날짜, 사진 (FR-POST-09)
  event_date    date,
  image_paths   text[] not null default '{}' check (cardinality(image_paths) <= 5), -- post-images 저장소 안의 파일 경로

  -- 위치 (FR-MAP-03): Lost는 선택, Found는 좌표·상세 위치 필수
  lat           double precision,
  lng           double precision,
  place_name    text, -- 지도에서 고른 장소 이름
  place_detail  text, -- 상세 위치 (예: 청운관 3층 스터디룸 7)

  -- 보관 방식 (Found 전용): ① 직접 보관 ② 발견 장소에 둠 ③ 상세 위치에 둠
  --   ③은 명세의 '다른 장소에 맡김'을 팀 결정으로 넓힌 것 (맡긴 경우 + 장소만 옮겨 둔 경우)
  --   옮겨 둔 장소는 place_detail(상세 위치)에 적음
  storage_type  text constraint posts_storage_type_check
                check (storage_type in ('keeping', 'left_at_found_place', 'left_at_detail_place')),

  -- 상태 (3.4 상태 정책)
  status        text not null default 'active' check (status in ('active', 'done', 'expired', 'deleted')),
  expires_at    timestamptz, -- Found만 사용: 등록 또는 재활성화 시점 + 30일

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  constraint posts_category_etc_required
    check (category <> '기타' or char_length(coalesce(category_etc, '')) > 0),
  constraint posts_location_pair
    check ((lat is null) = (lng is null)),
  constraint posts_found_required
    check (type <> 'found' or (
      lat is not null
      and char_length(coalesce(place_detail, '')) > 0
      and storage_type is not null
    )),
  constraint posts_lost_no_storage
    check (type <> 'lost' or storage_type is null)
);

-- 카테고리 추가 (2026-11-25): 표가 이미 있으면 위 정의가 적용되지 않으므로 검사 규칙을 다시 만듦
--   항목을 바꿀 때는 위 표 정의, 이 부분, src/constants/post.ts의 CATEGORIES를 함께 고칠 것
alter table public.posts drop constraint if exists posts_category_check;
alter table public.posts add constraint posts_category_check
  check (category in ('지갑/카드', '전자기기/이어폰', '충전기/보조배터리', '의류/잡화', '우산/양산', '열쇠/키링',
                      '가방/파우치', '도서/학용품', '텀블러/생활용품', '기타'));

create index if not exists posts_list_idx   on public.posts (status, type, created_at desc);
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);


-- ---------------------------------------------------------------------
-- 2. 자동 값 채우기 / 상태 변경 규칙
-- ---------------------------------------------------------------------

-- 등록 시: 작성자·상태·만료일은 화면에서 보낸 값을 믿지 않고 서버에서 정함
create or replace function public.posts_before_insert()
returns trigger
language plpgsql
as $$
begin
  new.author_id  := coalesce(auth.uid(), new.author_id); -- SQL Editor에서 직접 넣을 때는 auth.uid()가 없음
  new.status     := 'active';
  new.expires_at := case when new.type = 'found' then now() + interval '30 days' end;
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists posts_before_insert on public.posts;
create trigger posts_before_insert
  before insert on public.posts
  for each row execute function public.posts_before_insert();


-- 수정 시: 바꾸면 안 되는 값 고정 + 명세의 상태 전이만 허용
create or replace function public.posts_before_update()
returns trigger
language plpgsql
as $$
begin
  new.id         := old.id;
  new.author_id  := old.author_id;
  new.type       := old.type;
  new.created_at := old.created_at;

  if old.status = 'deleted' then
    raise exception '삭제된 게시물은 변경할 수 없습니다.';
  end if;

  if new.status <> old.status and not (
       (old.status = 'active'  and new.status in ('done', 'deleted'))                      -- 완료 처리, 삭제
    or (old.status = 'done'    and new.status in ('active', 'deleted'))                    -- 완료 취소(실수 방지, 팀 결정), 완료 후 삭제
    or (old.type = 'found' and old.status = 'expired' and new.status in ('active', 'deleted')) -- 재활성화, 삭제
    or (old.type = 'found' and old.status = 'active'  and new.status = 'expired'
        and old.expires_at <= now())                                                       -- 30일 만료 (자동 작업 또는 작성자가 재활성화 직전에)
  ) then
    raise exception '허용되지 않는 상태 변경입니다: % → %', old.status, new.status;
  end if;

  -- 재활성화하거나 완료를 취소한 Found는 지금부터 다시 30일 (FR-POST-07), 그 외에는 만료일 변경 불가
  if old.type = 'found' and old.status in ('expired', 'done') and new.status = 'active' then
    new.expires_at := now() + interval '30 days';
  else
    new.expires_at := old.expires_at;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists posts_before_update on public.posts;
create trigger posts_before_update
  before update on public.posts
  for each row execute function public.posts_before_update();


-- ---------------------------------------------------------------------
-- 3. 접근 규칙 (RLS)
--   - 조회: 누구나 (비회원 포함, FR-POST-03). 삭제된 글은 작성자 본인만
--   - 등록: 로그인한 회원이 본인 이름으로만
--   - 수정·삭제·완료·재활성화: 작성자만 (FR-POST-04)
--   - 실제 행 삭제(DELETE)는 막음 → 삭제는 status = 'deleted'로 처리 (기록 보존)
-- ---------------------------------------------------------------------
alter table public.posts enable row level security;

-- 표 접근 권한 (없으면 'permission denied for table posts')
-- 실제로 어떤 행을 보고 고칠 수 있는지는 아래 RLS 정책이 정함. DELETE 권한은 주지 않음
grant select on public.posts to anon, authenticated;
grant insert, update on public.posts to authenticated;
grant usage on sequence public.posts_id_seq to authenticated;

drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts
  for select to anon, authenticated
  using (status <> 'deleted' or author_id = auth.uid());

drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts
  for insert to authenticated
  with check (author_id = auth.uid());

drop policy if exists posts_update on public.posts;
create policy posts_update on public.posts
  for update to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());


-- ---------------------------------------------------------------------
-- 4. 홈·검색·지도용 목록 (진행 중인 글만)
--   자동 만료 작업이 돌기 전이라도 30일 지난 Found는 여기서 빠짐
--   사용 예: supabase.from('active_posts').select('*')
-- ---------------------------------------------------------------------
create or replace view public.active_posts
with (security_invoker = true)
as
select *
from public.posts
where status = 'active'
  and (expires_at is null or expires_at > now());

grant select on public.active_posts to anon, authenticated;


-- ---------------------------------------------------------------------
-- 5. 사진 저장소 (Storage)
--   - 버킷 이름: post-images (공개 읽기, 1장당 10MB)
--   - 업로드 경로: {로그인한 사용자 uid}/{파일명}  ← 본인 폴더에만 올리고 지울 수 있음
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'post-images', 'post-images', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic']
)
on conflict (id) do nothing;

drop policy if exists post_images_insert_own on storage.objects;
create policy post_images_insert_own on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists post_images_delete_own on storage.objects;
create policy post_images_delete_own on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = auth.uid()::text);


-- ---------------------------------------------------------------------
-- 6. Found 30일 자동 만료 (FR-POST-06)
--   1시간마다 30일 지난 진행 중 Found를 '만료'로 바꿈
--   ⚠️ pg_cron 확장이 필요함. 아래에서 오류가 나면
--      관리 화면 → Integrations → Cron 을 켠 뒤 이 부분만 다시 실행
-- ---------------------------------------------------------------------
create or replace function public.expire_found_posts()
returns integer
language sql
security definer
set search_path = public
as $$
  with expired as (
    update public.posts
    set status = 'expired'
    where type = 'found' and status = 'active' and expires_at <= now()
    returning 1
  )
  select count(*)::int from expired;
$$;

-- 회원·비회원이 직접 호출하지 못하게 막음
revoke execute on function public.expire_found_posts() from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.unschedule('expire-found-posts')
where exists (select 1 from cron.job where jobname = 'expire-found-posts');

select cron.schedule('expire-found-posts', '0 * * * *', 'select public.expire_found_posts()');
