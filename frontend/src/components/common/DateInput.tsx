import { useRef } from 'react'
import { inputClass } from './styles'

interface DateInputProps {
  id?: string
  value: string // YYYY-MM-DD
  onChange: (value: string) => void
  max?: string
  placeholder?: string
  invalid?: boolean
}

function CalendarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1M15.5 16.5h1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

/** YYYY.MM.DD 형태로 보여주는 날짜 입력 (클릭 시 브라우저 기본 달력) */
export default function DateInput({ id, value, onChange, max, placeholder = 'YYYY.MM.DD', invalid }: DateInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const openPicker = () => {
    const el = inputRef.current
    if (!el) return
    if (typeof el.showPicker === 'function') el.showPicker()
    else el.focus()
  }

  return (
    <div className="relative">
      <button
        id={id}
        type="button"
        onClick={openPicker}
        aria-invalid={invalid}
        className={`${inputClass} flex h-11 items-center justify-between text-left`}
      >
        <span className={value ? 'text-gray-900' : 'text-gray-400'}>{value ? value.replace(/-/g, '.') : placeholder}</span>
        <span className="text-gray-500">
          <CalendarIcon />
        </span>
      </button>
      <input
        ref={inputRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        max={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pointer-events-none absolute inset-0 opacity-0"
      />
    </div>
  )
}
