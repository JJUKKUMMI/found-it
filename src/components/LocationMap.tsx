import { useEffect, useRef, useState } from 'react';
import { loadKakaoMap } from '../lib/kakaoMap';
import type { PostType } from '../types/post';
import './LocationMap.css';

interface Props {
  lat: number;
  lng: number;
  type: PostType;
}

/** 위치 하나를 마커로 보여주는 작은 지도 (상세 페이지용) */
export default function LocationMap({ lat, lng, type }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    loadKakaoMap()
      .then((kakao) => {
        if (cancelled || !ref.current) return;
        const position = new kakao.maps.LatLng(lat, lng);
        const map = new kakao.maps.Map(ref.current, { center: position, level: 2 });

        const marker = document.createElement('span');
        marker.className = `marker marker--${type}`;
        new kakao.maps.CustomOverlay({ map, position, content: marker, yAnchor: 1 });
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [lat, lng, type]);

  return (
    <div className="location-map">
      <div ref={ref} className="location-map__canvas" />
      {error && <p className="location-map__error">{error}</p>}
    </div>
  );
}
