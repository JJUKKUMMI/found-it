export type PostType = 'FOUND' | 'LOST'

export type ItemCategory =
  | 'ELECTRONICS'
  | 'WALLET'
  | 'CARD'
  | 'BAG'
  | 'CLOTHING'
  | 'ACCESSORY'
  | 'BOOK'
  | 'KEY'
  | 'ETC'

/** 현재 보관 방식 */
export type StorageType = 'KEEPING' | 'LEFT_AT_FOUND_PLACE' | 'LEFT_AT_DETAIL_PLACE'

/** 지도에서 선택한 습득 위치 */
export interface PickedLocation {
  lat: number | null // 지도 미사용(임시 입력)일 때 null
  lng: number | null
  placeName: string
}

/** Found(습득물) 등록 폼 입력값 */
export interface FoundPostForm {
  title: string
  itemName: string
  category: ItemCategory | ''
  categoryEtc: string // category가 'ETC'일 때 직접 입력한 카테고리
  foundDate: string // YYYY-MM-DD
  description: string
  images: File[]
  location: PickedLocation | null
  locationDetail: string
  storageType: StorageType | ''
}

export type FoundPostFormErrors = Partial<Record<keyof FoundPostForm, string>>
