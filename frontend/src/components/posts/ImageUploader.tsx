import { useEffect, useRef, useState } from 'react'
import { MAX_IMAGE_SIZE_MB, MAX_IMAGES } from '../../constants/post'

interface ImageUploaderProps {
  images: File[]
  onChange: (images: File[]) => void
  onError?: (message: string) => void
}

/** 사진 첨부 (가로 스크롤 썸네일, 최대 MAX_IMAGES장) */
export default function ImageUploader({ images, onChange, onError }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const [previews, setPreviews] = useState<string[]>([])
  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [images])

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    e.target.value = '' // 같은 파일 다시 선택 가능하도록

    const oversized = selected.filter((f) => f.size > MAX_IMAGE_SIZE_MB * 1024 * 1024)
    if (oversized.length > 0) onError?.(`사진은 한 장당 ${MAX_IMAGE_SIZE_MB}MB 이하만 올릴 수 있어요.`)

    const valid = selected.filter((f) => f.type.startsWith('image/') && f.size <= MAX_IMAGE_SIZE_MB * 1024 * 1024)
    const next = [...images, ...valid]
    if (next.length > MAX_IMAGES) onError?.(`사진은 최대 ${MAX_IMAGES}장까지 올릴 수 있어요.`)
    onChange(next.slice(0, MAX_IMAGES))
  }

  const remove = (index: number) => onChange(images.filter((_, i) => i !== index))

  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {images.length < MAX_IMAGES && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 text-gray-500 hover:bg-gray-50"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4 8a2 2 0 012-2h1.5l1.2-1.8A1 1 0 019.5 4h5a1 1 0 01.8.4L16.5 6H18a2 2 0 012 2v9a2 2 0 01-2 2H6a2 2 0 01-2-2V8z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <span className="text-xs">
            {images.length}/{MAX_IMAGES}
          </span>
        </button>
      )}

      {previews.map((url, i) => (
        <div key={url} className="relative size-20 shrink-0">
          <img src={url} alt={`첨부 사진 ${i + 1}`} className="size-full rounded-lg border border-line object-cover" />
          {i === 0 && (
            <span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-black/60 py-0.5 text-center text-[10px] text-white">
              대표 사진
            </span>
          )}
          <button
            type="button"
            aria-label={`사진 ${i + 1} 삭제`}
            onClick={() => remove(i)}
            className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-gray-800 text-xs text-white"
          >
            ×
          </button>
        </div>
      ))}

      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={handleSelect} />
    </div>
  )
}
