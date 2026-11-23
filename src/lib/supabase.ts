import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Supabase 클라이언트
 * .env에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY가 없으면 null (임시 저장소 모드로 동작)
 */
export const supabase =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          // 브라우저(탭)를 닫으면 로그아웃 (FR-AUTH-03, 방식은 팀 확정 후 조정)
          storage: window.sessionStorage,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;
