import type { Category } from '../types/post';
import type { StorageType } from '../types/postForm';

/** 등록·수정·홈 필터에서 같은 순서로 사용. '기타'는 항상 마지막 */
export const CATEGORIES: Category[] = [
  '지갑/카드',
  '전자기기/이어폰',
  '충전기/보조배터리',
  '의류/잡화',
  '우산/양산',
  '열쇠/키링',
  '가방/파우치',
  '도서/학용품',
  '텀블러/생활용품',
  '기타',
];

/** 이 카테고리를 고르면 직접 입력 칸을 보여줌 */
export const ETC_CATEGORY: Category = '기타';

export const STORAGE_TYPES: { value: StorageType; label: string }[] = [
  { value: 'keeping', label: '직접 보관하고 있어요' },
  { value: 'left_at_found_place', label: '발견 장소에 그대로 두었어요' },
  { value: 'left_at_detail_place', label: '상세 위치에 두었어요' },
];

export const MAX_IMAGES = 5;
export const MAX_IMAGE_SIZE_MB = 10;
export const MAX_TITLE_LENGTH = 50;
export const MAX_CATEGORY_ETC_LENGTH = 20;
export const MAX_DESCRIPTION_LENGTH = 1000;
