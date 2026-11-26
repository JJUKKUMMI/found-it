import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { fetchEditablePost, type EditablePost } from '../lib/posts';
import PostRegisterPage from './PostRegisterPage';
import './RegisterPage.css';

/** 게시물 수정 (/posts/:id/edit). 작성자만, 삭제되지 않은 글만 (FR-POST-04) */
export default function PostEditPage() {
  const { id } = useParams();
  const postId = Number(id);
  const { user } = useAuth();
  const [post, setPost] = useState<EditablePost | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!Number.isInteger(postId) || postId <= 0) {
      setMessage('잘못된 주소예요.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    fetchEditablePost(postId)
      .then((p) => {
        if (cancelled) return;
        if (!p) setMessage('게시물을 찾을 수 없어요.');
        else if (p.authorId !== user?.uid) setMessage('본인 게시물만 수정할 수 있어요.');
        else if (p.status === 'deleted') setMessage('삭제된 게시물은 수정할 수 없어요.');
        else setPost(p);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setMessage('게시물을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      })
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [postId, user?.uid]);

  if (post) return <PostRegisterPage key={post.id} type={post.type} edit={{ id: post.id, form: post.form }} />;

  return (
    <main className="register">
      <p className="register__desc">{loading ? '게시물을 불러오는 중이에요...' : message}</p>
      {!loading && (
        <p className="register__desc">
          <Link to="/mypage">마이페이지로 돌아가기</Link>
        </p>
      )}
    </main>
  );
}
