export type PostType = 'lost' | 'found';

export type Category = '지갑/카드' | '전자기기/이어폰' | '의류/잡화' | '기타';

export interface Post {
  id: number;
  type: PostType;
  title: string;
  itemName: string;
  category: Category;
  place: string;
  date: string; // YYYY-MM-DD
  imageUrl?: string;
  /** 지도 좌표 (Lost는 선택, Found는 필수) */
  location?: { lat: number; lng: number };
}
