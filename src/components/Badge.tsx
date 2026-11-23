import type { PostType } from '../types/post';
import './Badge.css';

export default function Badge({ type }: { type: PostType }) {
  return <span className={`badge badge--${type}`}>{type === 'lost' ? 'Lost' : 'Found'}</span>;
}

export const statusLabel = (type: PostType) => (type === 'lost' ? '찾는 중' : '보관 중');

/** '2026-11-08' → '11.08' */
export const shortDate = (date: string) => date.slice(5).replace('-', '.');
