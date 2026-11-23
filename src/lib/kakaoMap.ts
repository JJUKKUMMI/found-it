/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    kakao: any;
  }
}

let loading: Promise<any> | null = null;

/** 카카오맵 SDK를 한 번만 불러오고, 준비되면 window.kakao를 돌려줍니다. */
export function loadKakaoMap(): Promise<any> {
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    const key = import.meta.env.VITE_KAKAO_MAP_KEY;
    if (!key) {
      reject(new Error('.env에 VITE_KAKAO_MAP_KEY가 없습니다.'));
      return;
    }

    const script = document.createElement('script');
    // libraries=services: 좌표 → 주소/건물명 변환 (등록 화면의 '선택한 장소')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&libraries=services&autoload=false`;
    script.onload = () => window.kakao.maps.load(() => resolve(window.kakao));
    script.onerror = () => {
      loading = null;
      reject(new Error('카카오맵 SDK를 불러오지 못했습니다. 키와 도메인 등록을 확인하세요.'));
    };
    document.head.appendChild(script);
  });

  return loading;
}

/** 국립부경대학교 대연캠퍼스 중앙 */
export const PKNU_CENTER = { lat: 35.1336, lng: 129.103 };
