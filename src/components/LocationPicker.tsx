import { useEffect, useRef, useState } from 'react';
import { loadKakaoMap, PKNU_CENTER } from '../lib/kakaoMap';
import './FormField.css';
import './LocationPicker.css';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface LocationValue {
  location: { lat: number; lng: number } | null;
  place: string;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  invalid?: boolean;
  /** 위치가 선택 항목일 때(Lost) '선택 취소' 버튼 표시 */
  clearable?: boolean;
}

/** 지도를 클릭해 위치를 선택하고, 선택한 장소 이름을 보여줍니다. (등록/수정 화면 공통) */
export default function LocationPicker({ value, onChange, invalid, clearable }: LocationPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const initialLocationRef = useRef(value.location); // 수정 화면: 처음 열 때 저장된 위치에 마커 표시
  const [error, setError] = useState('');

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let cancelled = false;
    loadKakaoMap()
      .then((kakao: any) => {
        if (cancelled || !containerRef.current) return;
        const initial = initialLocationRef.current;
        const center = new kakao.maps.LatLng(initial?.lat ?? PKNU_CENTER.lat, initial?.lng ?? PKNU_CENTER.lng);
        const map = new kakao.maps.Map(containerRef.current, { center, level: 3 });
        const marker = new kakao.maps.Marker({ position: center });
        markerRef.current = marker;
        if (initial) marker.setMap(map);
        const geocoder = new kakao.maps.services.Geocoder();

        kakao.maps.event.addListener(map, 'click', (e: any) => {
          marker.setPosition(e.latLng);
          marker.setMap(map);

          const lat: number = e.latLng.getLat();
          const lng: number = e.latLng.getLng();
          geocoder.coord2Address(lng, lat, (result: any[], status: string) => {
            const r = status === kakao.maps.services.Status.OK ? result[0] : undefined;
            const place =
              r?.road_address?.building_name || r?.road_address?.address_name || r?.address?.address_name || '선택한 위치';
            onChangeRef.current({ location: { lat, lng }, place });
          });
        });
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="location-picker">
      {error ? (
        <div className={`location-picker__map location-picker__fallback ${invalid ? 'is-invalid' : ''}`}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1113 0c0 5.4-6.5 11-6.5 11z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <p>지도를 불러오지 못했어요.</p>
          <p className="location-picker__hint">{error}</p>
        </div>
      ) : (
        <div ref={containerRef} className={`location-picker__map ${invalid ? 'is-invalid' : ''}`} />
      )}

      <div className="location-picker__selected">
        <div className="location-picker__selected-head">
          <p className="form-field__label">선택한 장소</p>
          {clearable && (value.location || value.place) && (
            <button
              type="button"
              className="location-picker__clear"
              onClick={() => {
                markerRef.current?.setMap(null);
                onChange({ location: null, place: '' });
              }}
            >
              선택 취소
            </button>
          )}
        </div>
        {error ? (
          // 지도 사용 불가 시 임시 입력
          <input
            aria-label="선택한 장소 (임시 입력)"
            className="form-input"
            placeholder="지도 대신 장소명을 입력해 주세요. 예: 중앙도서관"
            value={value.place}
            aria-invalid={invalid}
            onChange={(e) => onChange({ location: null, place: e.target.value })}
          />
        ) : (
          <p className={value.place ? 'location-picker__place' : 'location-picker__place is-empty'}>
            {value.place || '지도를 눌러 장소를 선택해 주세요.'}
          </p>
        )}
      </div>
    </div>
  );
}
