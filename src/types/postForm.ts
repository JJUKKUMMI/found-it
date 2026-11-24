import type { Category } from './post';

/** 현재 보관 방식 (Found 전용) */
export type StorageType = 'keeping' | 'left_at_found_place' | 'left_at_detail_place';

/** Lost·Found 등록 폼 입력값 (storageType은 Found에서만 사용) */
export interface PostForm {
  title: string;
  itemName: string;
  category: Category | '';
  categoryEtc: string; // category가 '기타'일 때 직접 입력한 값
  date: string; // 분실·습득 날짜 YYYY-MM-DD
  description: string;
  images: File[]; // 새로 올릴 사진
  savedImages: string[]; // 이미 저장된 사진 경로 (수정 시)
  location: { lat: number; lng: number } | null; // 지도에서 선택한 좌표 (Lost는 선택, Found는 필수)
  place: string; // 선택한 장소 이름 (예: 부경대학교 대연캠퍼스 중앙도서관)
  placeDetail: string; // 상세 위치 (예: 청운관 3층 스터디룸 7)
  storageType: StorageType | '';
}

export type PostFormErrors = Partial<Record<keyof PostForm, string>>;
