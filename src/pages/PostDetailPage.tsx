import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge, { STORAGE_STATUS, statusLabel } from '../components/Badge';
import LocationMap from '../components/LocationMap';
import NoImage from '../components/NoImage';
import PostOwnerActions, { type OwnerAction } from '../components/PostOwnerActions';
import { useAuth } from '../contexts/AuthContext';
import { fetchPostDetail, type PostDetail, type PostStatus } from '../lib/postDetail';
import './PostDetailPage.css';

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
  const [reloadKey, setReloadKey] = useState(0); // 작성자가 상태를 바꾸면 다시 불러오기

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
  }, [id, reloadKey]);

  if (loading) return <Message text="게시물을 불러오는 중이에요..." />;
  if (error) return <Message text={error} />;
  if (!post) return <Message text="게시물을 찾을 수 없어요." />;

  const isFound = post.type === 'found';
  const isMine = !!user && user.uid === post.authorId;
  const verb = isFound ? '습득' : '분실';
  const place = post.placeDetail || post.placeName || '위치 정보 없음';
  const canChat = post.status !== 'deleted' && !isMine;

  // 30일이 지났지만 자동 만료 작업(1시간 간격) 전이라 DB에 아직 active로 남은 Found
  const expiryPending = post.status === 'active' && !!post.expiresAt && new Date(post.expiresAt) <= new Date();

  const handleOwnerChanged = (action: OwnerAction) => {
    if (action === 'delete') {
      navigate('/mypage', { replace: true }); // 삭제한 글은 다시 볼 일이 없으니 마이페이지로
      return;
    }
    setReloadKey((k) => k + 1);
  };

  const handleChat = () => {
    if (!user) {
      alert('로그인이 필요한 서비스입니다.'); // 다른 회원 전용 화면(RequireAuth)과 같은 안내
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
  if (isFound && post.storageType) infoRows.push(['보관 상태', STORAGE_STATUS[post.storageType]]);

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
            <span>{statusLabel(post.type, post.storageType)}</span>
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
                <NoImage />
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
            {isMine && post.status !== 'deleted' && (
              <div className="detail__owner">
                <PostOwnerActions
                  post={{
                    id: post.id,
                    type: post.type,
                    title: post.title,
                    storageType: post.storageType,
                    status: expiryPending ? 'expired' : post.status,
                    expiryPending,
                  }}
                  onChanged={handleOwnerChanged}
                />
              </div>
            )}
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
