/**
 * 마이페이지 - 내 게시물 조회·상태 변경 (Supabase)
 * 표 구조·상태 전이 규칙: supabase/sql/001_posts.sql
 *
 * - 삭제는 실제 행 삭제가 아니라 status = 'deleted' (DB가 DELETE를 막아 둠, 채팅 기록 보존)
 * - 완료(done)는 다시 진행 중으로 되돌릴 수 있음 (실수 방지, 팀 결정)
 * - 재활성화는 만료(expired)된 Found만 가능
 * - Found를 재활성화하거나 완료를 취소하면 만료일은 DB가 지금 + 30일로 다시 정함
 */
import type { Category, PostType } from '../types/post';
import type { StorageType } from '../types/postForm';
import { getImageUrl } from './posts';
import { supabase } from './supabase';

export type PostStatus = 'active' | 'done' | 'expired' | 'deleted';

export interface MyPost {
  id: number;
  type: PostType;
  title: string;
  itemName: string;
  category: Category;
  place: string;
  date: string; // YYYY-MM-DD (분실·습득 날짜, 없으면 등록일)
  createdAt: string;
  imageUrl?: string;
  storageType: StorageType | null; // Found 보관 방식
  /** 화면 표시용 상태. 30일이 지났지만 자동 만료 작업(1시간 간격) 전인 Found도 'expired'로 본다 */
  status: Exclude<PostStatus, 'deleted'>;
  /** DB에 아직 active로 남아 있는 만료 글 (재활성화 시 만료 처리 후 바로 재활성화) */
  expiryPending: boolean;
}

interface MyPostRow {
  id: number;
  type: PostType;
  title: string;
  item_name: string;
  category: Category;
  event_date: string | null;
  image_paths: string[] | null;
  place_name: string | null;
  place_detail: string | null;
  storage_type: StorageType | null;
  status: PostStatus;
  expires_at: string | null;
  created_at: string;
}

export class MyPostError extends Error {}

function requireSupabase() {
  if (!supabase) throw new MyPostError('.env에 Supabase 키가 없어 게시물을 불러올 수 없어요.');
  return supabase;
}

function toMyPost(row: MyPostRow): MyPost {
  const pastExpiry = row.status === 'active' && !!row.expires_at && new Date(row.expires_at) <= new Date();
  const firstImage = row.image_paths?.[0];
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    itemName: row.item_name,
    category: row.category,
    place: row.place_detail || row.place_name || '위치 정보 없음',
    date: row.event_date ?? row.created_at.slice(0, 10),
    createdAt: row.created_at,
    imageUrl: firstImage ? getImageUrl(firstImage) : undefined,
    storageType: row.storage_type,
    status: pastExpiry ? 'expired' : (row.status as MyPost['status']),
    expiryPending: pastExpiry,
  };
}

/** 내 게시물 (삭제한 글 제외, 최신 등록순) */
export async function fetchMyPosts(uid: string): Promise<MyPost[]> {
  const { data, error } = await requireSupabase()
    .from('posts')
    .select('id, type, title, item_name, category, event_date, image_paths, place_name, place_detail, storage_type, status, expires_at, created_at')
    .eq('author_id', uid)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as MyPostRow[]).map(toMyPost);
}

/** 상태 변경. 본인 글이 아니면 RLS 때문에 0건이 바뀌므로 오류로 처리 */
async function updateStatus(id: number, status: PostStatus) {
  const { data, error } = await requireSupabase().from('posts').update({ status }).eq('id', id).select('id');
  if (error) {
    // DB 트리거의 상태 전이 검사 (예: 완료 → 진행 중)
    if (error.message.includes('허용되지 않는 상태 변경')) throw new MyPostError('지금 상태에서는 변경할 수 없어요.');
    throw error;
  }
  if (!data || data.length === 0) throw new MyPostError('본인 게시물만 변경할 수 있어요.');
}

/** 완료 처리 (FR-POST-05) */
export const completePost = (id: number) => updateStatus(id, 'done');

/** 진행 중으로 되돌리기: 만료된 Found 재활성화(FR-POST-07), 완료 취소 */
export async function reactivatePost(id: number, expiryPending = false) {
  // 30일이 지났지만 자동 만료 작업(1시간 간격) 전이라 DB에 아직 active로 남은 글은
  // 먼저 만료로 바꾼 뒤 재활성화한다 (기다리지 않고 바로 재활성화)
  if (expiryPending) await updateStatus(id, 'expired');
  await updateStatus(id, 'active');
}

/** 삭제 (FR-POST-04, 논리 삭제) */
export const deletePost = (id: number) => updateStatus(id, 'deleted');
