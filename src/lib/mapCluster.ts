/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Post, PostType } from '../types/post';

/** 핀 크기(px) — CampusMap.css의 .marker width/height와 같게 유지 */
export const MARKER_SIZE_PX = 22;

/**
 * 화면상 핀 중심 거리가 이 값(px) 이하면 하나로 묶는다.
 * 15px ≈ 핀 크기(22px)의 1/3 정도 겹친 상태. 확대할수록 같은 15px이 더 짧은 실제 거리가 된다.
 * (10px은 거의 붙은 핀이 따로 보여 휴대폰에서 누르기 어려워 15px로 조정, #56)
 */
export const CLUSTER_RADIUS_PX = 15;

export interface PostCluster {
  /** 묶인 게시물 id를 이어 붙인 값 (React key · 선택 비교용) */
  key: string;
  posts: Post[];
  /** 묶인 게시물 좌표의 평균 (핀을 찍을 위치) */
  lat: number;
  lng: number;
  /** 모두 같은 종류면 그 종류, 섞여 있으면 'mixed' */
  type: PostType | 'mixed';
}

/**
 * 현재 지도 확대 수준에서 화면상 가까운 게시물끼리 묶는다.
 * 화면 픽셀 거리로 판단하므로 확대할수록 핀이 나뉘고,
 * 최대로 확대해도 같은/아주 가까운 좌표는 계속 묶여 있다.
 */
export function clusterPosts(map: any, posts: Post[]): PostCluster[] {
  const { kakao } = window;
  const projection = map.getProjection();
  const groups: { x: number; y: number; posts: Post[] }[] = [];

  for (const post of posts) {
    if (!post.location) continue;
    const pt = projection.containerPointFromCoords(new kakao.maps.LatLng(post.location.lat, post.location.lng));
    // 가장 가까운 기존 묶음 찾기 (묶음 기준점 = 처음 들어간 핀 위치 → 결과가 흔들리지 않음)
    let best: (typeof groups)[number] | null = null;
    let bestDist = CLUSTER_RADIUS_PX;
    for (const g of groups) {
      const d = Math.hypot(g.x - pt.x, g.y - pt.y);
      if (d <= bestDist) {
        best = g;
        bestDist = d;
      }
    }
    if (best) best.posts.push(post);
    else groups.push({ x: pt.x, y: pt.y, posts: [post] });
  }

  return groups.map(({ posts: members }) => {
    const types = new Set(members.map((p) => p.type));
    return {
      key: members.map((p) => p.id).join('-'),
      posts: members,
      lat: members.reduce((s, p) => s + p.location!.lat, 0) / members.length,
      lng: members.reduce((s, p) => s + p.location!.lng, 0) / members.length,
      type: types.size === 1 ? members[0].type : 'mixed',
    };
  });
}
