import type { PostType } from '../types/post';
import type { StorageType } from '../types/postForm';
import './Badge.css';

export default function Badge({ type }: { type: PostType }) {
  return <span className={`badge badge--${type}`}>{type === 'lost' ? 'Lost' : 'Found'}</span>;
}

/** Found 보관 방식별 표시 문구 (등록 화면의 선택지와 1:1 대응) */
export const STORAGE_STATUS: Record<StorageType, string> = {
  keeping: '보관 중',
  left_at_found_place: '발견 장소에 있음',
  left_at_detail_place: '다른 장소에 맡김',
};

/** 카드·상세 상단의 상태 문구. Lost는 '찾는 중', Found는 보관 방식에 따라 다름 */
export const statusLabel = (type: PostType, storageType?: StorageType | null) =>
  type === 'lost' ? '찾는 중' : storageType ? STORAGE_STATUS[storageType] : '보관 중';

/** '2026-11-08' → '11.08' */
export const shortDate = (date: string) => date.slice(5).replace('-', '.');
