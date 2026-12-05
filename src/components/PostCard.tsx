import { Link } from 'react-router-dom';
import type { Post } from '../types/post';
import NoImage from './NoImage';
import Badge, { shortDate, statusLabel } from './Badge';
import './PostCard.css';

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link to={`/posts/${post.id}`} className="post-card">
      <div className="post-card__thumb">
        {post.imageUrl ? <img src={post.imageUrl} alt={post.itemName} /> : <NoImage />}
      </div>
      <div className="post-card__body">
        <div className="post-card__meta">
          <Badge type={post.type} />
          <span className="post-card__status">{statusLabel(post.type, post.storageType)}</span>
        </div>
        <p className="post-card__title">{post.title}</p>
        <p className="post-card__info">
          {/* 장소가 길면 한 줄에서 … 처리, 날짜는 항상 보이게 (전체는 상세 페이지에서) */}
          <span className="post-card__place">{post.place}</span>
          <span className="post-card__date"> · {shortDate(post.date)}</span>
        </p>
      </div>
    </Link>
  );
}
