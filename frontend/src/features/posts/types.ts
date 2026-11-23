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

/** Found(습득물) 등록 폼 입력값 */
export interface FoundPostForm {
  images: File[]
  title: string
  category: ItemCategory | ''
  foundPlace: string
  foundPlaceDetail: string
  foundAt: string // datetime-local 값 (YYYY-MM-DDTHH:mm)
  storagePlace: string
  description: string
}

export type FoundPostFormErrors = Partial<Record<keyof FoundPostForm, string>>
