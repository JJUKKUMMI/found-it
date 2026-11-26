/**
 * 게시물 API (Supabase)
 * 표 구조·규칙: supabase/sql/001_posts.sql
 */
import { ETC_CATEGORY } from '../constants/post';
import type { PostType } from '../types/post';
import type { PostForm } from '../types/postForm';
import { supabase } from './supabase';

const IMAGE_BUCKET = 'post-images';

export class PostError extends Error {}

function requireSupabase() {
  if (!supabase) throw new PostError('.env에 Supabase 키가 없어 게시물을 저장할 수 없어요.');
  return supabase;
}

/** 사진을 {작성자 uid}/{임의 이름} 경로로 올리고, 올린 경로 목록을 돌려준다 */
async function uploadImages(uid: string, files: File[]) {
  const client = requireSupabase();
  const paths: string[] = [];
  try {
    for (const file of files) {
      const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'jpg';
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const { error } = await client.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type || undefined });
      if (error) throw error;
      paths.push(path);
    }
    return paths;
  } catch (err) {
    await removeImages(paths);
    throw err;
  }
}

async function removeImages(paths: string[]) {
  if (paths.length === 0) return;
  await requireSupabase().storage.from(IMAGE_BUCKET).remove(paths);
}

/** 저장된 사진 경로 → 화면에 보여줄 주소 */
export function getImageUrl(path: string) {
  return requireSupabase().storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

function checkRequired(type: PostType, form: PostForm) {
  if (!form.category || (type === 'found' && (!form.location || !form.storageType))) {
    throw new PostError('필수 항목이 비어 있어요.');
  }
}

/** 폼 → DB 칸 (등록·수정 공통, 사진 제외) */
function toRow(type: PostType, form: PostForm) {
  return {
    title: form.title.trim(),
    item_name: form.itemName.trim(),
    category: form.category,
    category_etc: form.category === ETC_CATEGORY ? form.categoryEtc.trim() : null,
    description: form.description.trim(),
    event_date: form.date || null,
    lat: form.location?.lat ?? null,
    lng: form.location?.lng ?? null,
    place_name: form.place.trim() || null,
    place_detail: form.placeDetail.trim() || null,
    storage_type: type === 'found' ? form.storageType : null, // Lost는 보관 방식 없음
  };
}

/** Lost·Found 게시물 등록. 새 게시물 id를 돌려준다 */
export async function createPost(uid: string, type: PostType, form: PostForm): Promise<number> {
  const client = requireSupabase();
  checkRequired(type, form);

  const imagePaths = await uploadImages(uid, form.images);

  const { data, error } = await client
    .from('posts')
    .insert({ type, ...toRow(type, form), image_paths: imagePaths })
    .select('id')
    .single();

  if (error) {
    await removeImages(imagePaths); // 글 저장에 실패하면 올린 사진도 정리
    throw error;
  }
  return data.id as number;
}

/** 수정 화면에 채울 게시물 정보 */
export interface EditablePost {
  id: number;
  authorId: string;
  type: PostType;
  status: 'active' | 'done' | 'expired' | 'deleted';
  form: PostForm;
}

/** 수정할 게시물 불러오기. 없거나 볼 수 없으면 null */
export async function fetchEditablePost(id: number): Promise<EditablePost | null> {
  const { data, error } = await requireSupabase()
    .from('posts')
    .select(
      'id, author_id, type, status, title, item_name, category, category_etc, description, event_date, image_paths, lat, lng, place_name, place_detail, storage_type',
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    authorId: data.author_id,
    type: data.type,
    status: data.status,
    form: {
      title: data.title,
      itemName: data.item_name,
      category: data.category,
      categoryEtc: data.category_etc ?? '',
      date: data.event_date ?? '',
      description: data.description,
      images: [],
      savedImages: data.image_paths ?? [],
      location: data.lat != null && data.lng != null ? { lat: data.lat, lng: data.lng } : null,
      place: data.place_name ?? '',
      placeDetail: data.place_detail ?? '',
      storageType: data.storage_type ?? '',
    },
  };
}

/**
 * 게시물 수정 (FR-POST-04). 작성자 확인은 DB(RLS)가 한다.
 * originalPaths: 수정 전 저장돼 있던 사진 경로. 이번에 뺀 사진은 저장이 끝난 뒤 저장소에서 지운다.
 */
export async function updatePost(uid: string, id: number, type: PostType, form: PostForm, originalPaths: string[]) {
  const client = requireSupabase();
  checkRequired(type, form);

  const newPaths = await uploadImages(uid, form.images);

  const { data, error } = await client
    .from('posts')
    .update({ ...toRow(type, form), image_paths: [...form.savedImages, ...newPaths] })
    .eq('id', id)
    .select('id');

  if (error || !data || data.length === 0) {
    await removeImages(newPaths); // 저장에 실패하면 새로 올린 사진도 정리
    if (error) {
      if (error.message.includes('삭제된 게시물')) throw new PostError('삭제된 게시물은 수정할 수 없어요.');
      throw error;
    }
    throw new PostError('본인 게시물만 수정할 수 있어요.'); // RLS 때문에 0건 수정
  }

  // 뺀 사진 정리 (실패해도 글 수정은 끝났으므로 무시)
  const removed = originalPaths.filter((p) => !form.savedImages.includes(p));
  await removeImages(removed).catch((err) => console.error(err));
}
