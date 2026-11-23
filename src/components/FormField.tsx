import type { ReactNode } from 'react';
import './FormField.css';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

/** 라벨 + 입력 + 에러 메시지 묶음 (등록/수정 화면 공통) */
export default function FormField({ label, htmlFor, required, error, children }: FormFieldProps) {
  return (
    <div className="form-field">
      <label htmlFor={htmlFor} className="form-field__label">
        {label}
        {required && ' *'}
      </label>
      {children}
      {error && (
        <p role="alert" className="form-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
