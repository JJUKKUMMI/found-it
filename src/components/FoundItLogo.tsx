import {
  BASE_H,
  DOT_ANCHOR_Y,
  DOT_X,
  LETTERS,
  PIN_FRAMES,
  PIN_VISUAL_SCALE,
} from '../lib/logoIntroAnimation';

/** 글자 사이 간격 — 소개 화면 애니메이션(.logo-anim gap)과 같게 */
const LETTER_GAP = 6;

/**
 * 'Found It.' 로고 (마지막 점이 지도 핀인 최종 모양)
 * 소개 화면 애니메이션과 같은 원본 벡터로 그려서 어떤 크기에서도 선명하다.
 * 색은 CSS color(currentColor)를 따르고, 크기는 height(또는 width)로 조절한다.
 */
const shapes = (() => {
  let x = 0;
  const parts: { d: string; transform: string; evenodd: boolean; pin?: boolean }[] = [];
  LETTERS.forEach((l, i) => {
    if (l.ch === '.') {
      // 소개 화면 마지막 장면과 같은 위치·크기의 핀 (핀 끝 = 점의 바닥)
      const pin = PIN_FRAMES[1];
      const left = x + DOT_X - pin.tipX * PIN_VISUAL_SCALE;
      const top = DOT_ANCHOR_Y - pin.tipY * PIN_VISUAL_SCALE;
      parts.push({ d: pin.d, transform: `translate(${left} ${top}) scale(${PIN_VISUAL_SCALE})`, evenodd: true, pin: true });
    } else if (l.d) {
      parts.push({ d: l.d, transform: `translate(${x} ${BASE_H - l.h})`, evenodd: l.fr === 'evenodd' });
    }
    x += l.w + (i < LETTERS.length - 1 ? LETTER_GAP : 0);
  });
  return { parts, width: x + 2 }; // 핀이 점보다 살짝 커서 오른쪽 여유
})();

/** title을 비우면 장식용으로 보고 화면 읽기 프로그램에서 숨긴다 */
export default function FoundItLogo({ className, title = 'Found It.' }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      // 아래 +2: 핀 끝 테두리가 잘리지 않게
      viewBox={`0 0 ${shapes.width} ${BASE_H + 2}`}
      fill="currentColor"
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      {shapes.parts.map((p, i) => (
        <path
          key={i}
          d={p.d}
          transform={p.transform}
          fillRule={p.evenodd ? 'evenodd' : undefined}
          clipRule={p.evenodd ? 'evenodd' : undefined}
          // 소개 화면 마지막 핀과 같은 두께 (원본 핀이 살짝 얇아서 테두리 1px 추가)
          stroke={p.pin ? 'currentColor' : undefined}
          strokeWidth={p.pin ? 1 : undefined}
        />
      ))}
    </svg>
  );
}
