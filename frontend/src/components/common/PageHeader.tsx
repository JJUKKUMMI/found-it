import { useNavigate } from 'react-router-dom'

interface PageHeaderProps {
  title: string
  onBack?: () => void
}

/** 상단 고정 헤더 (뒤로가기 + 제목) — 다른 화면에서도 재사용 */
export default function PageHeader({ title, onBack }: PageHeaderProps) {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center border-b border-line bg-white px-2">
      <button
        type="button"
        aria-label="뒤로가기"
        onClick={onBack ?? (() => navigate(-1))}
        className="flex size-10 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <h1 className="flex-1 text-center text-base font-semibold">{title}</h1>
      <div className="size-10" />
    </header>
  )
}
