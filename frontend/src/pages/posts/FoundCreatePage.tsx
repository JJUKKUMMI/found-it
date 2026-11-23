import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import FormField from '../../components/common/FormField'
import PageHeader from '../../components/common/PageHeader'
import { inputClass } from '../../components/common/styles'
import ImageUploader from '../../components/posts/ImageUploader'
import {
  CAMPUS_PLACES,
  ITEM_CATEGORIES,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  STORAGE_PLACES,
} from '../../constants/post'
import type { FoundPostForm, FoundPostFormErrors } from '../../types/post'

const initialForm: FoundPostForm = {
  images: [],
  title: '',
  category: '',
  foundPlace: '',
  foundPlaceDetail: '',
  foundAt: '',
  storagePlace: '',
  description: '',
}

/** 현재 시각을 datetime-local 형식(YYYY-MM-DDTHH:mm)으로 */
function nowLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

function validate(form: FoundPostForm): FoundPostFormErrors {
  const errors: FoundPostFormErrors = {}
  if (form.images.length === 0) errors.images = '습득물 사진을 1장 이상 올려주세요.'
  if (!form.title.trim()) errors.title = '제목을 입력해주세요.'
  if (!form.category) errors.category = '카테고리를 선택해주세요.'
  if (!form.foundPlace) errors.foundPlace = '습득 장소를 선택해주세요.'
  if (!form.foundAt) errors.foundAt = '습득 일시를 입력해주세요.'
  else if (form.foundAt > nowLocal()) errors.foundAt = '미래 시간은 선택할 수 없어요.'
  if (!form.storagePlace) errors.storagePlace = '보관 장소를 선택해주세요.'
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

  const isFilled =
    form.images.length > 0 &&
    form.title.trim() !== '' &&
    form.category !== '' &&
    form.foundPlace !== '' &&
    form.foundAt !== '' &&
    form.storagePlace !== ''

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      // TODO: 백엔드 API 확정 후 연동 (multipart/form-data 예상)
      console.log('[Found 등록]', form)
      await new Promise((r) => setTimeout(r, 500))
      navigate('/', { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <PageHeader title="습득물 등록" />

      <form id="found-form" onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-6 px-4 pb-28 pt-5">
        <FormField label="사진" required error={errors.images} hint="첫 번째 사진이 대표 사진이 돼요">
          <ImageUploader
            images={form.images}
            onChange={(images) => update('images', images)}
            onError={(msg) => setErrors((prev) => ({ ...prev, images: msg }))}
          />
        </FormField>

        <FormField
          label="제목"
          htmlFor="title"
          required
          error={errors.title}
          hint={`${form.title.length}/${MAX_TITLE_LENGTH}`}
        >
          <input
            id="title"
            className={inputClass}
            placeholder="예) 검정색 에어팟 프로 케이스"
            maxLength={MAX_TITLE_LENGTH}
            value={form.title}
            aria-invalid={!!errors.title}
            onChange={(e) => update('title', e.target.value)}
          />
        </FormField>

        <FormField label="카테고리" required error={errors.category}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="카테고리">
            {ITEM_CATEGORIES.map(({ value, label }) => {
              const selected = form.category === value
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => update('category', value)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                    selected
                      ? 'border-primary bg-primary-light font-semibold text-primary'
                      : 'border-line text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </FormField>

        <FormField label="습득 장소" htmlFor="foundPlace" required error={errors.foundPlace}>
          <select
            id="foundPlace"
            className={`${inputClass} ${form.foundPlace ? '' : 'text-gray-400'}`}
            value={form.foundPlace}
            aria-invalid={!!errors.foundPlace}
            onChange={(e) => update('foundPlace', e.target.value)}
          >
            <option value="" disabled>
              건물/장소를 선택해주세요
            </option>
            {CAMPUS_PLACES.map((p) => (
              <option key={p} value={p} className="text-gray-900">
                {p}
              </option>
            ))}
          </select>
          <input
            aria-label="상세 위치"
            className={inputClass}
            placeholder="상세 위치 (예: 3층 열람실 창가 자리)"
            value={form.foundPlaceDetail}
            onChange={(e) => update('foundPlaceDetail', e.target.value)}
          />
        </FormField>

        <FormField label="습득 일시" htmlFor="foundAt" required error={errors.foundAt}>
          <input
            id="foundAt"
            type="datetime-local"
            className={inputClass}
            max={nowLocal()}
            value={form.foundAt}
            aria-invalid={!!errors.foundAt}
            onChange={(e) => update('foundAt', e.target.value)}
          />
        </FormField>

        <FormField label="보관 장소" required error={errors.storagePlace}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="보관 장소">
            {STORAGE_PLACES.map((p) => {
              const selected = form.storagePlace === p
              return (
                <button
                  key={p}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => update('storagePlace', p)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                    selected
                      ? 'border-primary bg-primary-light font-semibold text-primary'
                      : 'border-line text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              )
            })}
          </div>
        </FormField>

        <FormField label="상세 설명" htmlFor="description" hint={`${form.description.length}/${MAX_DESCRIPTION_LENGTH}`}>
          <textarea
            id="description"
            rows={5}
            className={`${inputClass} resize-none`}
            placeholder="물건의 특징(색상, 브랜드, 스티커 등)을 적어주세요. 주인 확인에 필요한 정보는 일부만 공개하는 걸 추천해요."
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
        </FormField>
      </form>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md border-t border-line bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3">
        <button
          type="submit"
          form="found-form"
          disabled={submitting}
          className={`h-12 w-full rounded-xl text-base font-semibold text-white transition-colors ${
            isFilled ? 'bg-primary hover:bg-primary-dark' : 'bg-gray-300'
          } disabled:opacity-60`}
        >
          {submitting ? '등록 중...' : '등록하기'}
        </button>
      </div>
    </div>
  )
}
