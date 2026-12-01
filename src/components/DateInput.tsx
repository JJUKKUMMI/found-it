import './FormField.css';
import './DateInput.css';

interface DateInputProps {
  id?: string;
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  max?: string;
  placeholder?: string;
  invalid?: boolean;
}

/**
 * YYYY.MM.DD 형태로 보여주는 날짜 입력 (클릭 시 브라우저 기본 달력)
 *
 * 보이는 칸은 모양만 담당하고, 그 위에 투명한 진짜 날짜 입력칸을 덮어 사용자가 직접 누르게 한다.
 * 아이폰(Safari)은 사용자가 날짜 입력칸을 직접 눌러야만 달력을 띄우기 때문 (#51)
 */
export default function DateInput({ id, value, onChange, max, placeholder = 'YYYY.MM.DD', invalid }: DateInputProps) {
  return (
    <div className="date-input">
      <div aria-hidden="true" className={`form-input date-input__button ${invalid ? 'is-invalid' : ''}`}>
        <span className={value ? '' : 'date-input__placeholder'}>{value ? value.replace(/-/g, '.') : placeholder}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <rect x="3.5" y="5" width="17" height="15" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path
            d="M7.5 13h1M11.5 13h1M15.5 13h1M7.5 16.5h1M11.5 16.5h1M15.5 16.5h1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <input
        id={id}
        type="date"
        max={max}
        value={value}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => {
          // PC 크롬은 날짜 칸의 달력 아이콘을 눌러야만 달력이 떠서, 칸 어디를 눌러도 뜨도록 직접 연다
          try {
            e.currentTarget.showPicker?.();
          } catch {
            /* 지원하지 않거나 막힌 브라우저는 기본 동작에 맡김 (아이폰은 탭만으로 달력이 뜸) */
          }
        }}
        className="date-input__native"
      />
    </div>
  );
}
