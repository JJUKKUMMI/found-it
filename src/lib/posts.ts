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

/** Lost·Found 게시물 등록. 새 게시물 id를 돌려준다 */
export async function createPost(uid: string, type: PostType, form: PostForm): Promise<number> {
  const client = requireSupabase();
  const isFound = type === 'found';
  if (!form.category || (isFound && (!form.location || !form.storageType))) {
    throw new PostError('필수 항목이 비어 있어요.');
  }

  const imagePaths = await uploadImages(uid, form.images);

  const { data, error } = await client
    .from('posts')
    .insert({
      type,
      title: form.title.trim(),
      item_name: form.itemName.trim(),
      category: form.category,
      category_etc: form.category === ETC_CATEGORY ? form.categoryEtc.trim() : null,
      description: form.description.trim(),
      event_date: form.date || null,
      image_paths: imagePaths,
      lat: form.location?.lat ?? null,
      lng: form.location?.lng ?? null,
      place_name: form.place.trim() || null,
      place_detail: form.placeDetail.trim() || null,
      storage_type: isFound ? form.storageType : null, // Lost는 보관 방식 없음
    })
    .select('id')
    .single();

  if (error) {
    await removeImages(imagePaths); // 글 저장에 실패하면 올린 사진도 정리
    throw error;
  }
  return data.id as number;
}
