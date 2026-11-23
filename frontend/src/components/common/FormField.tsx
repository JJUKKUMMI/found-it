import type { ReactNode } from 'react'

interface FormFieldProps {
  label: string
  htmlFor?: string
  required?: boolean
  error?: string
  children: ReactNode
}

/** 라벨 + 입력 + 에러 메시지 묶음 */
export default function FormField({ label, htmlFor, required, error, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={htmlFor} className="text-sm font-medium text-gray-900">
        {label}
        {required && ' *'}
      </label>
      {children}
      {error && (
        <p role="alert" className="-mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
