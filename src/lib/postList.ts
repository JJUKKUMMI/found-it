/**
 * 홈 화면 게시물 조회 (Supabase)
 * 진행 중인 게시물만 보여주는 active_posts 뷰를 읽어 홈의 Post 형식으로 바꾼다.
 */
import { mockPosts } from '../data/mockPosts';
import type { Category, Post, PostType } from '../types/post';
import type { StorageType } from '../types/postForm';
import { getImageUrl } from './posts';
import { supabase } from './supabase';

interface PostRow {
  id: number;
  type: PostType;
  title: string;
  item_name: string;
  category: Category;
  event_date: string | null;
  image_paths: string[] | null;
  lat: number | null;
  lng: number | null;
  place_name: string | null;
  place_detail: string | null;
  storage_type: StorageType | null;
  created_at: string;
}

function toPost(row: PostRow): Post {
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
    storageType: row.storage_type,
    imageUrl: firstImage ? getImageUrl(firstImage) : undefined,
    location: row.lat != null && row.lng != null ? { lat: row.lat, lng: row.lng } : undefined,
  };
}

/** 진행 중인 게시물 전체 (최신 등록순). Supabase 키가 없으면 임시 데이터 */
export async function fetchActivePosts(): Promise<Post[]> {
  if (!supabase) return mockPosts;

  const { data, error } = await supabase
    .from('active_posts')
    .select('id, type, title, item_name, category, event_date, image_paths, lat, lng, place_name, place_detail, storage_type, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data as PostRow[]).map(toPost);
}
