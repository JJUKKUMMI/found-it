import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge from '../components/Badge';
import LocationMap from '../components/LocationMap';
import { useAuth } from '../contexts/AuthContext';
import { fetchPostDetail, type PostDetail, type PostStatus } from '../lib/postDetail';
import type { StorageType } from '../types/postForm';
import './PostDetailPage.css';

const STORAGE_LABEL: Record<StorageType, string> = {
  keeping: '직접 보관 중',
  left_at_found_place: '발견 장소에 둠',
  left_at_detail_place: '상세 위치에 둠',
};

/** 진행 중이 아닐 때 띄우는 안내 */
const STATUS_NOTICE: Record<Exclude<PostStatus, 'active'>, string> = {
  done: '주인을 찾아 완료된 게시물이에요.',
  expired: '게시 기간(30일)이 지나 만료된 게시물이에요.',
  deleted: '삭제된 게시물이에요.',
};

/** '2026-11-08' 또는 ISO 시각 → '2026.11.08' */
const fullDate = (value: string) => value.slice(0, 10).replace(/-/g, '.');

export default function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    const postId = Number(id);
    if (!Number.isInteger(postId)) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchPostDetail(postId)
      .then(setPost)
      .catch(() => setError('게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Message text="게시물을 불러오는 중이에요..." />;
  if (error) return <Message text={error} />;
  if (!post) return <Message text="게시물을 찾을 수 없어요." />;

  const isFound = post.type === 'found';
  const isMine = !!user && user.uid === post.authorId;
  const verb = isFound ? '습득' : '분실';
  const place = post.placeDetail || post.placeName || '위치 정보 없음';
  const canChat = post.status !== 'deleted' && !isMine;

  const handleChat = () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/posts/${post.id}`, search: '' } } });
      return;
    }
    navigate(`/chat?post=${post.id}`);
  };

  const infoRows: [string, string][] = [
    ['물품명', post.itemName],
    ['카테고리', post.category],
    [`${verb} 장소`, place],
    [`${verb} 날짜`, post.eventDate ? fullDate(post.eventDate) : '-'],
  ];
  if (isFound && post.storageType) infoRows.push(['보관 상태', STORAGE_LABEL[post.storageType]]);

  return (
    <main className="detail">
      <Link to="/" className="detail__back">
        ← 목록으로 돌아가기
      </Link>

      <article className="detail__card">
        {post.status !== 'active' && <p className="detail__notice">{STATUS_NOTICE[post.status]}</p>}

        <header className="detail__head">
          <div className="detail__meta">
            <Badge type={post.type} />
            <span>{isFound ? '보관 중' : '찾는 중'}</span>
          </div>
          <h1 className="detail__title">{post.title}</h1>
          <p className="detail__sub">
            {post.placeName || place} · {fullDate(post.createdAt)}
          </p>
        </header>

        <section className="detail__body">
          <div className="detail__gallery">
            <div className="detail__image">
              {post.imageUrls.length > 0 ? (
                <img src={post.imageUrls[imageIndex]} alt={post.itemName} />
              ) : (
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="9" cy="10" r="2" />
                  <path d="m21 16-5-5-9 9" />
                </svg>
              )}
            </div>
            {post.imageUrls.length > 1 && (
              <div className="detail__thumbs">
                {post.imageUrls.map((url, i) => (
                  <button
                    key={url}
                    className={`detail__thumb ${i === imageIndex ? 'is-active' : ''}`}
                    onClick={() => setImageIndex(i)}
                  >
                    <img src={url} alt={`사진 ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="detail__info">
            <h2 className="detail__section-title">물품 정보</h2>
            <dl className="detail__rows">
              {infoRows.map(([label, value]) => (
                <div key={label} className="detail__row">
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            {canChat && (
              <button className="detail__chat" onClick={handleChat}>
                {isFound ? '습득자와 채팅하기' : '분실자와 채팅하기'}
              </button>
            )}
            {isMine && <p className="detail__mine">내가 작성한 게시물이에요.</p>}
          </div>
        </section>

        <section className="detail__section">
          <h2 className="detail__section-title">상세 설명</h2>
          <p className="detail__desc">{post.description}</p>
        </section>

        <section className="detail__section">
          <h2 className="detail__section-title">{isFound ? '습득 위치' : '추정 분실 위치'}</h2>
          <p className="detail__place">{[post.placeName, post.placeDetail].filter(Boolean).join(' · ') || '위치 정보 없음'}</p>
          {post.location && <LocationMap lat={post.location.lat} lng={post.location.lng} type={post.type} />}
        </section>
      </article>
    </main>
  );
}

function Message({ text }: { text: string }) {
  return (
    <main className="detail">
      <Link to="/" className="detail__back">
        ← 목록으로 돌아가기
      </Link>
      <p className="detail__message">{text}</p>
    </main>
  );
}
