import type { ItemCategory, StorageType } from './types'

// TODO: 요구사항 명세서 기준으로 카테고리 목록 확정 필요
export const ITEM_CATEGORIES: { value: ItemCategory; label: string }[] = [
  { value: 'ELECTRONICS', label: '전자기기' },
  { value: 'WALLET', label: '지갑' },
  { value: 'CARD', label: '카드/신분증' },
  { value: 'BAG', label: '가방' },
  { value: 'CLOTHING', label: '의류' },
  { value: 'ACCESSORY', label: '액세서리' },
  { value: 'BOOK', label: '도서/문구' },
  { value: 'KEY', label: '열쇠' },
  { value: 'ETC', label: '기타' },
]

export const STORAGE_TYPES: { value: StorageType; label: string }[] = [
  { value: 'KEEPING', label: '직접 보관하고 있어요' },
  { value: 'LEFT_AT_FOUND_PLACE', label: '발견 장소에 그대로 두었어요' },
  { value: 'LEFT_AT_DETAIL_PLACE', label: '상세 위치에 두었어요' },
]

/** 지도 기본 중심: 부경대학교 대연캠퍼스 중앙도서관 */
export const CAMPUS_CENTER = { lat: 35.1336, lng: 129.1031 }

export const MAX_IMAGES = 5
export const MAX_IMAGE_SIZE_MB = 10
export const MAX_TITLE_LENGTH = 50
export const MAX_CATEGORY_ETC_LENGTH = 20
export const MAX_DESCRIPTION_LENGTH = 1000
