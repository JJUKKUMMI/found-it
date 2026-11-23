import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { loadKakaoMap, PKNU_CENTER } from '../lib/kakaoMap';
import type { Post } from '../types/post';
import Badge, { shortDate } from './Badge';
import './CampusMap.css';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** 카카오맵 위에 게시물 마커와 상세 팝업을 표시합니다. */
export default function CampusMap({ posts }: { posts: Post[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  // 마커를 그릴 DOM 요소 (카카오 CustomOverlay에 붙이고 React로 내용을 채움)
  const [slots, setSlots] = useState<{ post: Post; el: HTMLDivElement }[]>([]);
  const [popupEl, setPopupEl] = useState<HTMLDivElement | null>(null);
  const popupOverlay = useRef<any>(null);

  // 1) 지도 생성
  useEffect(() => {
    let cancelled = false;
    loadKakaoMap()
      .then((kakao) => {
        if (cancelled || !containerRef.current) return;
        const m = new kakao.maps.Map(containerRef.current, {
          center: new kakao.maps.LatLng(PKNU_CENTER.lat, PKNU_CENTER.lng),
          level: 3,
        });
        kakao.maps.event.addListener(m, 'click', () => setSelectedId(null));

        const el = document.createElement('div');
        popupOverlay.current = new kakao.maps.CustomOverlay({ content: el, yAnchor: 1.25, zIndex: 3, clickable: true });
        setPopupEl(el);
        setMap(m);
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) 게시물이 바뀔 때마다 마커 다시 그리기
  useEffect(() => {
    if (!map) return;
    const { kakao } = window;
    const created = posts
      .filter((p) => p.location)
      .map((post) => {
        const el = document.createElement('div');
        const overlay = new kakao.maps.CustomOverlay({
          map,
          position: new kakao.maps.LatLng(post.location!.lat, post.location!.lng),
          content: el,
          yAnchor: 1,
          zIndex: 2,
          clickable: true, // 마커 클릭이 지도 클릭(팝업 닫기)으로 번지지 않게
        });
        return { post, el, overlay };
      });
    setSlots(created.map(({ post, el }) => ({ post, el })));
    return () => created.forEach(({ overlay }) => overlay.setMap(null));
  }, [map, posts]);

  // 3) 선택한 게시물 팝업 위치
  const selected = posts.find((p) => p.id === selectedId && p.location);
  useEffect(() => {
    const overlay = popupOverlay.current;
    if (!map || !overlay) return;
    if (selected?.location) {
      overlay.setPosition(new window.kakao.maps.LatLng(selected.location.lat, selected.location.lng));
      overlay.setMap(map);
    } else {
      overlay.setMap(null);
    }
  }, [map, selected]);

  return (
    <div className="campus-map">
      <div ref={containerRef} className="campus-map__canvas" />
      {error && <p className="campus-map__error">{error}</p>}

      {slots.map(({ post, el }) =>
        createPortal(
          <button
            className={`marker marker--${post.type}`}
            onClick={() => setSelectedId(post.id)}
            aria-label={post.title}
          />,
          el,
          post.id,
        ),
      )}

      {popupEl &&
        selected &&
        createPortal(
          <div className="map-popup">
            <Badge type={selected.type} />
            <p className="map-popup__title">{selected.title}</p>
            <div className="map-popup__footer">
              <span>
                {selected.place} · {shortDate(selected.date)}
              </span>
              <Link to={`/posts/${selected.id}`} className="map-popup__link">
                상세보기
              </Link>
            </div>
          </div>,
          popupEl,
        )}
    </div>
  );
}
