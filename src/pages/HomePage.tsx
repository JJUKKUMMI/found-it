import { useEffect, useMemo, useState } from 'react';
import CampusMap from '../components/CampusMap';
import HomeIntro, { shouldShowIntro } from '../components/HomeIntro';
import PostCard from '../components/PostCard';
import { fetchActivePosts } from '../lib/postList';
import type { Category, Post, PostType } from '../types/post';
import './HomePage.css';

type TypeFilter = 'all' | PostType;
type SortOrder = 'latest' | 'oldest';

const typeTabs: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

const categories: Category[] = ['지갑/카드', '전자기기/이어폰', '의류/잡화', '기타'];

export default function HomePage() {
  const [keyword, setKeyword] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortOrder>('latest');
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // 처음 들어왔을 때 보여주는 소개 화면 (로고 애니메이션)
  const [showIntro, setShowIntro] = useState(shouldShowIntro);

  // Supabase에서 진행 중인 게시물 불러오기
  useEffect(() => {
    fetchActivePosts()
      .then(setAllPosts)
      .catch(() => setError('게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'))
      .finally(() => setLoading(false));
  }, []);

  // 검색어 · Lost/Found · 카테고리 · 정렬 적용
  const posts = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const sortKey = (p: Post) => p.createdAt ?? p.date;
    return allPosts
      .filter((p) => type === 'all' || p.type === type)
      .filter((p) => category === 'all' || p.category === category)
      .filter((p) => !q || p.title.toLowerCase().includes(q) || p.itemName.toLowerCase().includes(q))
      .sort((a, b) => (sort === 'latest' ? sortKey(b).localeCompare(sortKey(a)) : sortKey(a).localeCompare(sortKey(b))));
  }, [allPosts, keyword, type, category, sort]);

  return (
    <main className="home">
      {showIntro && <HomeIntro onClose={() => setShowIntro(false)} />}
      <section className="panel search-panel">
        <h2 className="panel__title">분실물 찾기</h2>
        <p className="panel__desc">잃어버린 물건을 캠퍼스 지도에서 찾아보세요.</p>

        <div className="search-box">
          <input
            type="search"
            placeholder="어떤 물건을 찾으시나요?"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </div>

        <div className="type-tabs">
          {typeTabs.map((t) => (
            <button
              key={t.value}
              className={`type-tab ${type === t.value ? 'is-active' : ''}`}
              onClick={() => setType(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="result-bar">
          <strong>검색 결과 {posts.length}건</strong>
          <div className="result-bar__filters">
            <select value={category} onChange={(e) => setCategory(e.target.value as Category | 'all')}>
              <option value="all">전체</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortOrder)}>
              <option value="latest">최신순</option>
              <option value="oldest">오래된순</option>
            </select>
          </div>
        </div>

        <ul className="post-list">
          {posts.map((p) => (
            <li key={p.id}>
              <PostCard post={p} />
            </li>
          ))}
          {loading && <li className="post-list__empty">게시물을 불러오는 중이에요...</li>}
          {!loading && error && <li className="post-list__empty">{error}</li>}
          {!loading && !error && posts.length === 0 && <li className="post-list__empty">검색 결과가 없어요.</li>}
        </ul>
      </section>

      <section className="panel map-panel">
        <div className="map-panel__head">
          <h2 className="panel__title">캠퍼스 지도</h2>
          <p className="panel__desc">검색 결과에 해당하는 위치를 지도에서 확인하세요.</p>
        </div>
        <CampusMap posts={posts} />
      </section>
    </main>
  );
}
