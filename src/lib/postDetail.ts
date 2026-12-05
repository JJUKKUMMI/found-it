/**
 * 게시물 상세 조회 (Supabase)
 * 완료·만료된 글도 보여주고 안내를 띄우기 위해 posts 표를 직접 읽는다.
 * (삭제된 글은 RLS 때문에 작성자 본인에게만 조회됨)
 */
import { mockPosts } from '../data/mockPosts';
import type { Category, PostType } from '../types/post';
import type { StorageType } from '../types/postForm';
import { getImageUrl } from './posts';
import { supabase } from './supabase';

export type PostStatus = 'active' | 'done' | 'expired' | 'deleted';

export interface PostDetail {
  id: number;
  authorId: string;
  type: PostType;
  status: PostStatus;
  title: string;
  itemName: string;
  category: string; // '기타'면 직접 입력한 값
  description: string;
  eventDate: string | null; // 분실·습득 날짜
  createdAt: string;
  imageUrls: string[];
  location: { lat: number; lng: number } | null;
  placeName: string | null;
  placeDetail: string | null;
  storageType: StorageType | null;
  expiresAt: string | null; // Found 게시 기간 끝 (작성자 버튼의 만료 판단용)
}

interface PostRow {
  id: number;
  author_id: string;
  type: PostType;
  status: PostStatus;
  title: string;
  item_name: string;
  category: Category;
  category_etc: string | null;
  description: string;
  event_date: string | null;
  created_at: string;
  image_paths: string[] | null;
  lat: number | null;
  lng: number | null;
  place_name: string | null;
  place_detail: string | null;
  storage_type: StorageType | null;
  expires_at: string | null;
}

function toDetail(row: PostRow): PostDetail {
  return {
    id: row.id,
    authorId: row.author_id,
    type: row.type,
    status: row.status,
    title: row.title,
    itemName: row.item_name,
    category: row.category === '기타' && row.category_etc ? `기타 (${row.category_etc})` : row.category,
    description: row.description,
    eventDate: row.event_date,
    createdAt: row.created_at,
    imageUrls: (row.image_paths ?? []).map(getImageUrl),
    location: row.lat != null && row.lng != null ? { lat: row.lat, lng: row.lng } : null,
    placeName: row.place_name,
    placeDetail: row.place_detail,
    storageType: row.storage_type,
    expiresAt: row.expires_at,
  };
}

/** id로 게시물 하나 조회. 없거나 볼 수 없으면 null */
export async function fetchPostDetail(id: number): Promise<PostDetail | null> {
  if (!supabase) {
    // Supabase 키가 없을 때: 홈의 임시 데이터로 화면만 확인
    const p = mockPosts.find((m) => m.id === id);
    if (!p) return null;
    return {
      id: p.id,
      authorId: '',
      type: p.type,
      status: 'active',
      title: p.title,
      itemName: p.itemName,
      category: p.category,
      description: '임시 데이터입니다.',
      eventDate: p.date,
      createdAt: p.date,
      imageUrls: [],
      location: p.location ?? null,
      placeName: null,
      placeDetail: p.place,
      storageType: p.type === 'found' ? 'keeping' : null,
      expiresAt: null,
    };
  }

  const { data, error } = await supabase
    .from('posts')
    .select(
      'id, author_id, type, status, title, item_name, category, category_etc, description, event_date, created_at, image_paths, lat, lng, place_name, place_detail, storage_type, expires_at',
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data ? toDetail(data as PostRow) : null;
}
