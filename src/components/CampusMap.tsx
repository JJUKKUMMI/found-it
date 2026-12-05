import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { loadKakaoMap, PKNU_CENTER } from '../lib/kakaoMap';
import { clusterPosts, type PostCluster } from '../lib/mapCluster';
import type { Post } from '../types/post';
import Badge, { shortDate } from './Badge';
import NoImage from './NoImage';
import './CampusMap.css';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** 팝업과 지도 테두리 사이에 남길 여백(px) */
const POPUP_MARGIN_PX = 12;

/** 지도에서 선택한 핀 (단일 게시물 또는 여러 건이 묶인 핀) */
interface Selection {
  ids: number[];
  lat: number;
  lng: number;
}

/** 카카오맵 위에 게시물 마커와 상세 팝업을 표시합니다. 가까운 핀은 n건으로 묶어 보여줍니다. */
export default function CampusMap({ posts }: { posts: Post[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [level, setLevel] = useState(3);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState<Selection | null>(null);
  // 마커를 그릴 DOM 요소 (카카오 CustomOverlay에 붙이고 React로 내용을 채움)
  const [slots, setSlots] = useState<{ cluster: PostCluster; el: HTMLDivElement }[]>([]);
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
        kakao.maps.event.addListener(m, 'click', () => setSelection(null));
        // 확대/축소하면 묶음이 달라지므로 열린 팝업은 닫고, 확대 애니메이션이 끝난 뒤 다시 묶는다
        kakao.maps.event.addListener(m, 'zoom_changed', () => setSelection(null));
        kakao.maps.event.addListener(m, 'idle', () => setLevel(m.getLevel()));

        const el = document.createElement('div');
        // 팝업 안 목록을 스크롤할 때 지도가 확대/이동되지 않도록
        ['wheel', 'touchstart', 'touchmove'].forEach((type) =>
          el.addEventListener(type, (e) => e.stopPropagation(), { passive: true }),
        );
        popupOverlay.current = new kakao.maps.CustomOverlay({ content: el, yAnchor: 1.25, zIndex: 3, clickable: true });
        setPopupEl(el);
        setMap(m);
        setLevel(m.getLevel());
      })
      .catch((e: Error) => setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) 현재 확대 수준에서 가까운 게시물끼리 묶기
  const clusters = useMemo(() => (map ? clusterPosts(map, posts) : []), [map, posts, level]);

  // 3) 묶음이 바뀔 때마다 마커 다시 그리기
  useEffect(() => {
    if (!map) return;
    const { kakao } = window;
    const created = clusters.map((cluster) => {
      const el = document.createElement('div');
      const overlay = new kakao.maps.CustomOverlay({
        map,
        position: new kakao.maps.LatLng(cluster.lat, cluster.lng),
        content: el,
        yAnchor: 1,
        zIndex: 2,
        clickable: true, // 마커 클릭이 지도 클릭(팝업 닫기)으로 번지지 않게
      });
      return { cluster, el, overlay };
    });
    setSlots(created.map(({ cluster, el }) => ({ cluster, el })));
    return () => created.forEach(({ overlay }) => overlay.setMap(null));
  }, [map, clusters]);

  // 4) 선택한 핀의 게시물 (검색 조건이 바뀌어 사라진 게시물은 제외)
  const selectedPosts = selection ? posts.filter((p) => selection.ids.includes(p.id)) : [];
  const showPopup = selection && selectedPosts.length > 0;
  useEffect(() => {
    const overlay = popupOverlay.current;
    if (!map || !overlay) return;
    if (showPopup) {
      overlay.setPosition(new window.kakao.maps.LatLng(selection.lat, selection.lng));
      overlay.setMap(map);
    } else {
      overlay.setMap(null);
    }
  }, [map, selection, showPopup]);

  // 5) 팝업이 지도 밖으로 잘리면, 팝업이 다 보이도록 지도를 살짝 옮긴다
  useEffect(() => {
    if (!map || !showPopup || !popupEl || !containerRef.current) return;
    const frame = requestAnimationFrame(() => {
      const box = containerRef.current!.getBoundingClientRect();
      const pop = popupEl.getBoundingClientRect();
      const m = POPUP_MARGIN_PX;
      // 지도 중심을 (dx, dy)만큼 옮기면 화면의 내용은 반대로 움직인다
      let dx = 0;
      let dy = 0;
      if (pop.left < box.left + m) dx = pop.left - (box.left + m);
      else if (pop.right > box.right - m) dx = pop.right - (box.right - m);
      if (pop.top < box.top + m) dy = pop.top - (box.top + m);
      else if (pop.bottom > box.bottom - m) dy = pop.bottom - (box.bottom - m);
      if (!dx && !dy) return;
      const projection = map.getProjection();
      const center = projection.containerPointFromCoords(map.getCenter());
      map.panTo(projection.coordsFromContainerPoint(new window.kakao.maps.Point(center.x + dx, center.y + dy)));
    });
    return () => cancelAnimationFrame(frame);
  }, [map, selection, showPopup, popupEl]);

  // 리스트 팝업이 지도보다 커지지 않도록 지도 높이에 맞춰 리스트 높이 제한
  const mapHeight = containerRef.current?.clientHeight ?? 400;
  const listMaxHeight = Math.max(120, Math.min(260, mapHeight - 130));

  const selectCluster = (c: PostCluster) => setSelection({ ids: c.posts.map((p) => p.id), lat: c.lat, lng: c.lng });

  return (
    <div className="campus-map">
      <div ref={containerRef} className="campus-map__canvas" />
      {error && <p className="campus-map__error">{error}</p>}

      {slots.map(({ cluster, el }) =>
        createPortal(
          <button
            className="marker-btn"
            onClick={() => selectCluster(cluster)}
            aria-label={cluster.posts.length > 1 ? `게시물 ${cluster.posts.length}건` : cluster.posts[0].title}
          >
            <span className={`marker marker--${cluster.type}`} />
            {cluster.posts.length > 1 && <span className="marker__count">{cluster.posts.length}건</span>}
          </button>,
          el,
          cluster.key,
        ),
      )}

      {popupEl &&
        showPopup &&
        createPortal(
          selectedPosts.length === 1 ? (
            <SinglePopup post={selectedPosts[0]} />
          ) : (
            <ListPopup posts={selectedPosts} maxHeight={listMaxHeight} />
          ),
          popupEl,
        )}
    </div>
  );
}

/** 핀 하나 = 게시물 하나일 때의 팝업 */
function SinglePopup({ post }: { post: Post }) {
  return (
    <div className="map-popup">
      <Badge type={post.type} />
      <p className="map-popup__title">{post.title}</p>
      <div className="map-popup__footer">
        {/* 장소가 길면 … 처리, 날짜는 항상 보이게 */}
        <span className="map-popup__info">
          <span className="map-popup__place">{post.place}</span>
          <span className="map-popup__date"> · {shortDate(post.date)}</span>
        </span>
        <Link to={`/posts/${post.id}`} className="map-popup__link">
          상세보기
        </Link>
      </div>
    </div>
  );
}

/** 여러 건이 묶인 핀을 눌렀을 때의 목록 팝업 */
function ListPopup({ posts, maxHeight }: { posts: Post[]; maxHeight: number }) {
  return (
    <div className="map-popup map-popup--list">
      <p className="map-popup__head">이 위치의 게시물 {posts.length}건</p>
      <ul className="map-popup__list" style={{ maxHeight }}>
        {posts.map((p) => (
          <li key={p.id}>
            <Link to={`/posts/${p.id}`} className="map-popup__item">
              <div className="map-popup__thumb">
                {p.imageUrl ? <img src={p.imageUrl} alt={p.itemName} /> : <NoImage />}
              </div>
              <div className="map-popup__item-body">
                <Badge type={p.type} />
                <p className="map-popup__item-title">{p.title}</p>
                <p className="map-popup__item-info map-popup__info">
                  <span className="map-popup__place">{p.place}</span>
                  <span className="map-popup__date"> · {shortDate(p.date)}</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
