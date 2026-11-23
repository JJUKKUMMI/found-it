import { useEffect, useRef, useState } from 'react'
import { inputClass } from '../../../components/common/styles'
import { KAKAO_MAP_KEY, loadKakaoMap } from '../../../lib/kakaoMap'
import { CAMPUS_CENTER } from '../constants'
import type { PickedLocation } from '../types'

interface LocationPickerProps {
  value: PickedLocation | null
  onChange: (location: PickedLocation) => void
  invalid?: boolean
}

function MapPinIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1113 0c0 5.4-6.5 11-6.5 11z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

/** 지도를 클릭해 습득 위치를 선택 (카카오맵) */
export default function LocationPicker({ value, onChange, invalid }: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onChangeRef = useRef(onChange)
  const [loadError, setLoadError] = useState<string | null>(KAKAO_MAP_KEY ? null : 'NO_KEY')

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (!KAKAO_MAP_KEY || !containerRef.current) return
    let cancelled = false

    loadKakaoMap()
      .then((k) => {
        if (cancelled || !containerRef.current) return
        const center = new k.maps.LatLng(CAMPUS_CENTER.lat, CAMPUS_CENTER.lng)
        const map = new k.maps.Map(containerRef.current, { center, level: 3 })
        const marker = new k.maps.Marker({ position: center })
        const geocoder = new k.maps.services.Geocoder()

        k.maps.event.addListener(map, 'click', ({ latLng }) => {
          marker.setPosition(latLng)
          marker.setMap(map)

          const lat = latLng.getLat()
          const lng = latLng.getLng()
          geocoder.coord2Address(lng, lat, (result, status) => {
            const r = status === k.maps.services.Status.OK ? result[0] : undefined
            const placeName =
              r?.road_address?.building_name || r?.road_address?.address_name || r?.address?.address_name || '선택한 위치'
            onChangeRef.current({ lat, lng, placeName })
          })
        })
      })
      .catch((e: Error) => !cancelled && setLoadError(e.message))

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="flex flex-col gap-7">
      {loadError ? (
        <div
          className={`flex h-[248px] flex-col items-center justify-center gap-2 rounded-lg border bg-field px-6 text-center text-sm text-gray-500 ${
            invalid ? 'border-danger' : 'border-line'
          }`}
        >
          <MapPinIcon />
          {loadError === 'NO_KEY' ? (
            <>
              <p>지도를 표시하려면 카카오맵 API 키가 필요해요.</p>
              <p className="text-xs text-gray-400">frontend/.env.local 에 VITE_KAKAO_MAP_KEY 설정</p>
            </>
          ) : (
            <p>{loadError}</p>
          )}
        </div>
      ) : (
        <div
          ref={containerRef}
          className={`h-[248px] overflow-hidden rounded-lg border bg-field ${invalid ? 'border-danger' : 'border-line'}`}
        />
      )}

      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-medium text-gray-900">선택한 장소</p>
        {loadError ? (
          // 지도 키 설정 전 임시 입력
          <input
            aria-label="선택한 장소 (임시 입력)"
            className={`${inputClass} h-11`}
            placeholder="지도 대신 장소명을 입력해 주세요. 예: 중앙도서관"
            value={value?.placeName ?? ''}
            aria-invalid={invalid}
            onChange={(e) => onChange({ lat: null, lng: null, placeName: e.target.value })}
          />
        ) : (
          <p className={`text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
            {value?.placeName ?? '지도를 눌러 장소를 선택해 주세요.'}
          </p>
        )}
      </div>
    </div>
  )
}
