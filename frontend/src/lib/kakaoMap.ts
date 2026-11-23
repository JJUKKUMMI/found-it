/**
 * 카카오맵 SDK 로더
 * - 키는 frontend/.env.local 의 VITE_KAKAO_MAP_KEY (JavaScript 키)
 * - 카카오 개발자 콘솔 > 플랫폼 > Web 에 http://localhost:5173 등록 필요
 */
export const KAKAO_MAP_KEY = import.meta.env.VITE_KAKAO_MAP_KEY as string | undefined

let loadPromise: Promise<typeof kakao> | null = null

export function loadKakaoMap(): Promise<typeof kakao> {
  if (!KAKAO_MAP_KEY) return Promise.reject(new Error('VITE_KAKAO_MAP_KEY가 설정되지 않았어요.'))
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_MAP_KEY}&libraries=services&autoload=false`
    script.async = true
    script.onload = () => {
      const k = window.kakao
      if (!k) return reject(new Error('카카오맵 SDK를 불러오지 못했어요.'))
      k.maps.load(() => resolve(k))
    }
    script.onerror = () => {
      loadPromise = null
      reject(new Error('카카오맵 SDK를 불러오지 못했어요.'))
    }
    document.head.appendChild(script)
  })
  return loadPromise
}
