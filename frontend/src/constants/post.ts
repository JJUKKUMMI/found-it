import type { ItemCategory } from '../types/post'

// TODO: 요구사항 명세서 기준으로 카테고리/장소 목록 확정 필요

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

export const CAMPUS_PLACES = [
  '도서관',
  '학생회관',
  '공학관',
  '인문관',
  '체육관',
  '기숙사',
  '식당',
  '셔틀버스',
  '기타',
] as const

export const STORAGE_PLACES = ['직접 보관 중', '학생회실', '학과 사무실', '도서관 안내데스크', '기타'] as const

export const MAX_IMAGES = 5
export const MAX_IMAGE_SIZE_MB = 10
export const MAX_TITLE_LENGTH = 40
export const MAX_DESCRIPTION_LENGTH = 500
