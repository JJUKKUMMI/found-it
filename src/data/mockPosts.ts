import type { Post } from '../types/post';

// 백엔드(Supabase) 연결 전까지 쓰는 임시 데이터
export const mockPosts: Post[] = [
  {
    id: 1,
    type: 'found',
    title: '검은색 카드지갑을 주웠어요',
    itemName: '카드지갑',
    category: '지갑/카드',
    place: '핵심 역량 도서관 4층',
    date: '2026-11-08',
    location: { lat: 35.1329, lng: 129.1027 } // 임시 좌표,
  },
  {
    id: 2,
    type: 'lost',
    title: '에어팟을 잃어버렸어요',
    itemName: '에어팟 프로',
    category: '전자기기/이어폰',
    place: '청운관 3층 스터디룸 7',
    date: '2026-11-07',
    location: { lat: 35.1347, lng: 129.1039 } // 임시 좌표,
  },
];
