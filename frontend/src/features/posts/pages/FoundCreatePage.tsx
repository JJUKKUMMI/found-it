import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import DateInput from '../../../components/common/DateInput'
import FormField from '../../../components/common/FormField'
import { cardClass, inputClass } from '../../../components/common/styles'
import ImageUploader from '../components/ImageUploader'
import LocationPicker from '../components/LocationPicker'
import {
  ITEM_CATEGORIES,
  MAX_CATEGORY_ETC_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  STORAGE_TYPES,
} from '../constants'
import type { FoundPostForm, FoundPostFormErrors } from '../types'

const initialForm: FoundPostForm = {
  title: '',
  itemName: '',
  category: '',
  categoryEtc: '',
  foundDate: '',
  description: '',
  images: [],
  location: null,
  locationDetail: '',
  storageType: '',
}

/** 오늘 날짜 (YYYY-MM-DD, 로컬 기준) */
function today() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

function validate(form: FoundPostForm): FoundPostFormErrors {
  const errors: FoundPostFormErrors = {}
  if (!form.title.trim()) errors.title = '게시물 제목을 입력해 주세요.'
  if (!form.itemName.trim()) errors.itemName = '물품명을 입력해 주세요.'
  if (!form.category) errors.category = '카테고리를 선택해 주세요.'
  else if (form.category === 'ETC' && !form.categoryEtc.trim()) errors.categoryEtc = '카테고리를 직접 입력해 주세요.'
  if (form.foundDate && form.foundDate > today()) errors.foundDate = '미래 날짜는 선택할 수 없어요.'
  if (!form.description.trim()) errors.description = '상세 설명을 입력해 주세요.'
  if (!form.location?.placeName.trim()) errors.location = '습득 위치를 선택해 주세요.'
  if (!form.locationDetail.trim()) errors.locationDetail = '상세 위치를 입력해 주세요.'
  if (!form.storageType) errors.storageType = '현재 보관 방식을 선택해 주세요.'
  return errors
}

export default function FoundCreatePage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<FoundPostForm>(initialForm)
  const [errors, setErrors] = useState<FoundPostFormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const update = <K extends keyof FoundPostForm>(key: K, value: FoundPostForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    setSubmitting(true)
    try {
      // TODO: 백엔드 API 확정 후 연동 (multipart/form-data 예상)
      const payload = {
        ...form,
        categoryEtc: form.category === 'ETC' ? form.categoryEtc.trim() : '', // 기타가 아니면 비움
      }
      console.log('[Found 등록]', payload)
      await new Promise((r) => setTimeout(r, 500))
      navigate('/', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1256px] px-4 pb-16 pt-12 sm:px-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-gray-900">I Found It.</h1>
      <p className="mt-3 text-sm text-gray-600">발견한 물건의 정보와 습득 위치를 입력해 주세요.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-6">
        {/* 게시물 제목 */}
        <section className={`${cardClass} px-8 py-[22px]`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <label htmlFor="title" className="shrink-0 text-xl font-bold text-gray-900">
              게시물 제목 *
            </label>
            <input
              id="title"
              className={`${inputClass} h-11 flex-1`}
              placeholder="게시물의 제목을 입력해 주세요."
              maxLength={MAX_TITLE_LENGTH}
              value={form.title}
              aria-invalid={!!errors.title}
              onChange={(e) => update('title', e.target.value)}
            />
          </div>
          {errors.title && (
            <p role="alert" className="mt-2 text-xs text-danger sm:pl-[150px]">
              {errors.title}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[628fr_540fr]">
          {/* 물품 정보 */}
          <section className={`${cardClass} px-8 pb-16 pt-8`}>
            <h2 className="text-xl font-bold text-gray-900">물품 정보</h2>

            <div className="mt-8 flex flex-col gap-8">
              <FormField label="물품명" htmlFor="itemName" required error={errors.itemName}>
                <input
                  id="itemName"
                  className={`${inputClass} h-11`}
                  placeholder="예: 에어팟 프로 2세대"
                  value={form.itemName}
                  aria-invalid={!!errors.itemName}
                  onChange={(e) => update('itemName', e.target.value)}
                />
              </FormField>

              <FormField label="카테고리" htmlFor="category" required error={errors.category}>
                <div className="relative">
                  <select
                    id="category"
                    className={`${inputClass} h-11 appearance-none pr-10 ${form.category ? '' : 'text-gray-400!'}`}
                    value={form.category}
                    aria-invalid={!!errors.category}
                    onChange={(e) => {
                      update('category', e.target.value as FoundPostForm['category'])
                      setErrors((prev) => ({ ...prev, categoryEtc: undefined }))
                    }}
                  >
                    <option value="" disabled>
                      카테고리를 선택해 주세요.
                    </option>
                    {ITEM_CATEGORIES.map(({ value, label }) => (
                      <option key={value} value={value} className="text-gray-900">
                        {label}
                      </option>
                    ))}
                  </select>
                  <svg
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                    width="10"
                    height="6"
                    viewBox="0 0 10 6"
                    aria-hidden="true"
                  >
                    <path d="M0 0h10L5 6z" fill="currentColor" />
                  </svg>
                </div>
                {form.category === 'ETC' && (
                  <>
                    <input
                      aria-label="기타 카테고리 직접 입력"
                      autoFocus
                      className={`${inputClass} h-11`}
                      placeholder="카테고리를 직접 입력해 주세요. 예: 우산"
                      maxLength={MAX_CATEGORY_ETC_LENGTH}
                      value={form.categoryEtc}
                      aria-invalid={!!errors.categoryEtc}
                      onChange={(e) => update('categoryEtc', e.target.value)}
                    />
                    {errors.categoryEtc && (
                      <p role="alert" className="-mt-1 text-xs text-danger">
                        {errors.categoryEtc}
                      </p>
                    )}
                  </>
                )}
              </FormField>

              <FormField label="습득 날짜" htmlFor="foundDate" error={errors.foundDate}>
                <DateInput
                  id="foundDate"
                  value={form.foundDate}
                  max={today()}
                  invalid={!!errors.foundDate}
                  onChange={(v) => update('foundDate', v)}
                />
              </FormField>

              <FormField label="상세 설명" htmlFor="description" required error={errors.description}>
                <textarea
                  id="description"
                  rows={4}
                  className={`${inputClass} h-[100px] resize-none py-3`}
                  placeholder="물품의 특징과 분실 당시 상황 등을 입력해 주세요."
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  value={form.description}
                  aria-invalid={!!errors.description}
                  onChange={(e) => update('description', e.target.value)}
                />
              </FormField>

              <FormField label="물품 사진" error={errors.images}>
                <ImageUploader
                  images={form.images}
                  onChange={(images) => update('images', images)}
                  onError={(msg) => setErrors((prev) => ({ ...prev, images: msg }))}
                />
              </FormField>
            </div>
          </section>

          {/* 습득 위치 */}
          <section className={`${cardClass} px-8 pb-8 pt-8`}>
            <h2 className="text-xl font-bold text-gray-900">습득 위치 *</h2>
            <p className="mt-4 text-sm text-gray-600">지도에서 물건을 발견한 장소를 선택해 주세요.</p>

            <div className="mt-6">
              <LocationPicker
                value={form.location}
                invalid={!!errors.location}
                onChange={(loc) => update('location', loc)}
              />
              {errors.location && (
                <p role="alert" className="mt-2 text-xs text-danger">
                  {errors.location}
                </p>
              )}
            </div>

            <div className="mt-8">
              <FormField label="상세 위치" htmlFor="locationDetail" required error={errors.locationDetail}>
                <input
                  id="locationDetail"
                  className={`${inputClass} h-11`}
                  placeholder="예: 청운관 3층 스터디룸 7"
                  value={form.locationDetail}
                  aria-invalid={!!errors.locationDetail}
                  onChange={(e) => update('locationDetail', e.target.value)}
                />
              </FormField>
            </div>

            <fieldset className="mt-12" aria-invalid={!!errors.storageType}>
              <legend className="text-sm font-medium text-gray-900">현재 보관 방식 *</legend>
              <div className="mt-5 flex flex-col gap-4">
                {STORAGE_TYPES.map(({ value, label }) => (
                  <label key={value} className="flex cursor-pointer items-center gap-3 text-sm text-gray-800">
                    <input
                      type="radio"
                      name="storageType"
                      value={value}
                      checked={form.storageType === value}
                      onChange={() => update('storageType', value)}
                      className="size-[18px] cursor-pointer accent-primary"
                    />
                    {label}
                  </label>
                ))}
              </div>
              {errors.storageType && (
                <p role="alert" className="mt-3 text-xs text-danger">
                  {errors.storageType}
                </p>
              )}
            </fieldset>
          </section>
        </div>

        {/* 하단 버튼 */}
        <div className="mt-1 flex justify-end gap-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="h-12 w-[118px] rounded-md border border-line bg-white text-[15px] text-gray-800 hover:bg-gray-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-[166px] rounded-md bg-primary text-[15px] font-medium text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {submitting ? '등록 중...' : 'Found 등록하기'}
          </button>
        </div>
      </form>
    </main>
  )
}
