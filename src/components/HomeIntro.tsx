import { useEffect, useRef, useState } from 'react';
import { LOGO_INTRO_TOTAL_MS, playLogoIntro } from '../lib/logoIntroAnimation';
import './HomeIntro.css';

const SEEN_KEY = 'foundit:intro-seen';
const LEAVE_MS = 700; // CSS .home-intro transition 시간과 같게
const MAX_LOGO_SCALE = 2.1;

/** 이번 방문(탭)에서 아직 소개 화면을 안 봤으면 true. 주소에 ?intro 를 붙이면 항상 표시 */
export function shouldShowIntro(): boolean {
  if (new URLSearchParams(window.location.search).has('intro')) return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

/**
 * 홈에 처음 들어왔을 때 상단 바 아래를 덮는 소개 화면.
 * 로고 애니메이션이 재생되고, 화면을 클릭(또는 Enter/Space/Esc)하면 위로 걷히며 홈이 드러난다.
 */
export default function HomeIntro({ onClose }: { onClose: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scalerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // 로고 애니메이션 재생
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = playLogoIntro(stageRef.current!, { reducedMotion: reduced });
    const hintTimer = window.setTimeout(() => setShowHint(true), reduced ? 0 : LOGO_INTRO_TOTAL_MS);
    rootRef.current?.focus();
    return () => {
      stop();
      clearTimeout(hintTimer);
    };
  }, []);

  // 화면 너비에 맞춰 로고 크기 조절 (원본 로고 높이 74px 기준)
  useEffect(() => {
    const root = rootRef.current!;
    const fit = () => {
      const natural = stageRef.current!.offsetWidth;
      const scale = Math.min(MAX_LOGO_SCALE, (root.clientWidth - 48) / natural);
      scalerRef.current!.style.transform = `scale(${scale})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  // 소개 화면이 떠 있는 동안 뒤쪽 페이지 스크롤 막기
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const leave = () => {
    if (leaving) return;
    setLeaving(true);
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* 저장소를 못 써도 소개 화면만 다시 뜰 뿐 */
    }
    window.setTimeout(onClose, LEAVE_MS);
  };

  return (
    <div
      ref={rootRef}
      className={`home-intro ${leaving ? 'is-leaving' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Found It. 홈으로 들어가기"
      onClick={leave}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          leave();
        }
      }}
    >
      <div ref={scalerRef} className="home-intro__logo">
        <div ref={stageRef} className="logo-anim" aria-hidden="true" />
      </div>
      <p className={`home-intro__hint ${showHint ? 'is-visible' : ''}`}>화면을 클릭하면 홈으로 이동해요</p>
    </div>
  );
}
