import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Badge, { shortDate, statusLabel } from '../components/Badge';
import PostOwnerActions from '../components/PostOwnerActions';
import { useAuth } from '../contexts/AuthContext';
import { MyPostError, fetchMyPosts, type MyPost } from '../lib/myPosts';
import { CATEGORIES } from '../constants/post';
import type { Category, PostType } from '../types/post';
import './MyPage.css';

type TypeFilter = 'all' | PostType;
type SortOrder = 'latest' | 'oldest';

const typeTabs: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

/** 화면 표시 상태 (DB: active / done / expired) */
function statusText(post: MyPost) {
  if (post.status === 'done') return '찾기 완료';
  if (post.status === 'expired') return '만료됨';
  return statusLabel(post.type, post.storageType); // 홈·상세와 같은 문구
}

export default function MyPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [posts, setPosts] = useState<MyPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [sort, setSort] = useState<SortOrder>('latest');

  const load = useCallback(async () => {
    if (!user) return;
    setLoadError('');
    try {
      setPosts(await fetchMyPosts(user.uid));
    } catch (err) {
      console.error(err);
      setLoadError(err instanceof MyPostError ? err.message : '게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(
    () => ({
      total: posts.length,
      lost: posts.filter((p) => p.type === 'lost').length,
      found: posts.filter((p) => p.type === 'found').length,
    }),
    [posts],
  );

  const visiblePosts = useMemo(
    () =>
      posts
        .filter((p) => type === 'all' || p.type === type)
        .filter((p) => category === 'all' || p.category === category)
        .sort((a, b) =>
          sort === 'latest' ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt),
        ),
    [posts, type, category, sort],
  );

  const handleLogout = async () => {
    // 먼저 홈으로 이동해야 회원 전용 화면의 '로그인 필요' 안내가 뜨지 않음
    navigate('/', { replace: true });
    await logout();
  };

  if (!user) return null; // RequireAuth가 막아 주지만 타입상 확인

  return (
    <main className="mypage">
      <h1 className="mypage__title">마이페이지</h1>
      <p className="mypage__desc">내가 등록한 게시물과 진행 상태를 관리하세요.</p>

      <div className="mypage__columns">
        {/* 프로필 */}
        <aside className="profile">
          <div className="profile__header">
            <div className="profile__avatar" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
              </svg>
            </div>
            <div>
              <p className="profile__nickname">{user.nickname}</p>
              <p className="profile__id">@{user.id}</p>
            </div>
          </div>

          <dl className="profile__stats">
            <div className="profile__stat">
              <dt>내 게시물</dt>
              <dd>{counts.total}건</dd>
            </div>
            <div className="profile__stat">
              <dt>Lost</dt>
              <dd>{counts.lost}건</dd>
            </div>
            <div className="profile__stat">
              <dt>Found</dt>
              <dd>{counts.found}건</dd>
            </div>
          </dl>

          <div className="profile__actions">
            <button type="button" onClick={() => alert('준비 중인 기능이에요.')}>
              계정 정보 수정
            </button>
            <button type="button" onClick={handleLogout}>
              로그아웃
            </button>
          </div>
        </aside>

        {/* 내 게시물 */}
        <section className="my-posts">
          <div className="my-posts__head">
            <h2 className="my-posts__title">
              내 게시물 <span>{counts.total}건</span>
            </h2>
            <div className="my-posts__filters">
              <select
                className="my-posts__sort"
                aria-label="카테고리"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category | 'all')}
              >
                <option value="all">전체</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="my-posts__sort"
                aria-label="정렬"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOrder)}
              >
                <option value="latest">최신순</option>
                <option value="oldest">오래된순</option>
              </select>
            </div>
          </div>

          <div className="my-posts__tabs">
            {typeTabs.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`my-posts__tab ${type === t.value ? 'is-active' : ''}`}
                onClick={() => setType(t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="my-posts__empty">불러오는 중...</p>
          ) : loadError ? (
            <p role="alert" className="my-posts__empty">
              {loadError}
            </p>
          ) : visiblePosts.length === 0 ? (
            <p className="my-posts__empty">
              {posts.length === 0 ? '등록한 게시물이 없어요.' : '조건에 맞는 게시물이 없어요.'}
            </p>
          ) : (
            <ul className="my-posts__list">
              {visiblePosts.map((post) => (
                <li key={post.id} className="my-post">
                  <Link to={`/posts/${post.id}`} className="my-post__summary">
                    <div className="my-post__thumb">
                      {post.imageUrl && <img src={post.imageUrl} alt={post.itemName} />}
                    </div>
                    <div className="my-post__body">
                      <div className="my-post__meta">
                        <Badge type={post.type} />
                        <span className={`my-post__status my-post__status--${post.status}`}>{statusText(post)}</span>
                      </div>
                      <p className="my-post__title">{post.title}</p>
                      <p className="my-post__info">
                        {post.place} · {shortDate(post.date)}
                      </p>
                    </div>
                  </Link>

                  <PostOwnerActions post={post} onChanged={load} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
