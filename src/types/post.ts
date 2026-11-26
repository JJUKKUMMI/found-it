import type { StorageType } from './postForm';

export type PostType = 'lost' | 'found';

export type Category = '지갑/카드' | '전자기기/이어폰' | '충전기/보조배터리' | '의류/잡화' | '우산/양산' | '열쇠/키링' | '가방/파우치' | '도서/학용품' | '텀블러/생활용품' | '기타';

export interface Post {
  id: number;
  type: PostType;
  title: string;
  itemName: string;
  category: Category;
  place: string;
  date: string; // YYYY-MM-DD (분실·습득 날짜, 없으면 등록일)
  createdAt?: string; // 등록 시각 (정렬용)
  storageType?: StorageType | null; // Found 보관 방식
  imageUrl?: string;
  /** 지도 좌표 (Lost는 선택, Found는 필수) */
  location?: { lat: number; lng: number };
}
