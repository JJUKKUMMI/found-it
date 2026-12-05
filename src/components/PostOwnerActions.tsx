import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { MyPostError, completePost, deletePost, reactivatePost } from '../lib/myPosts';
import type { PostType } from '../types/post';
import type { StorageType } from '../types/postForm';
import { statusLabel } from './Badge';
import Modal from './Modal';
import './PostOwnerActions.css';

/** 작성자 버튼에 필요한 게시물 정보 (마이페이지·상세 공통) */
export interface OwnerPost {
  id: number;
  type: PostType;
  title: string;
  storageType: StorageType | null;
  /** 화면 표시용 상태 (30일 지났지만 자동 만료 전인 Found도 'expired') */
  status: 'active' | 'done' | 'expired';
  /** DB에는 아직 active로 남아 있는 만료 글 */
  expiryPending: boolean;
}

export type OwnerAction = 'status' | 'reactivate' | 'delete';

interface PostOwnerActionsProps {
  post: OwnerPost;
  /** 처리가 끝난 뒤 호출 (목록·상세 다시 불러오기, 삭제 후 이동 등) */
  onChanged: (action: OwnerAction) => void | Promise<void>;
}

/** 작성자 전용 버튼(상태 변경·재활성화·수정·삭제)과 확인 팝업 */
export default function PostOwnerActions({ post, onChanged }: PostOwnerActionsProps) {
  const [modal, setModal] = useState<OwnerAction | null>(null);
  const [nextStatus, setNextStatus] = useState<'active' | 'done'>('active');
  const [busy, setBusy] = useState(false);

  const activeLabel = statusLabel(post.type, post.storageType);

  const openModal = (kind: OwnerAction) => {
    setNextStatus(post.status === 'done' ? 'done' : 'active'); // 현재 상태를 선택한 채로 열기
    setModal(kind);
  };

  const closeModal = useCallback(() => setModal(null), []);

  const handleConfirm = async () => {
    if (!modal) return;
    setBusy(true);
    try {
      if (modal === 'status') await (nextStatus === 'done' ? completePost(post.id) : reactivatePost(post.id));
      if (modal === 'reactivate') await reactivatePost(post.id, post.expiryPending);
      if (modal === 'delete') await deletePost(post.id);
      setModal(null);
      await onChanged(modal);
    } catch (err) {
      console.error(err);
      alert(err instanceof MyPostError ? err.message : '처리 중 오류가 발생했어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="my-post__actions">
        {(post.status === 'active' || post.status === 'done') && (
          <button type="button" className="my-post__button my-post__button--status" onClick={() => openModal('status')}>
            상태 변경
          </button>
        )}
        {post.status === 'expired' && post.type === 'found' && (
          <button type="button" className="my-post__button my-post__button--status" onClick={() => openModal('reactivate')}>
            재활성화
          </button>
        )}
        <Link to={`/posts/${post.id}/edit`} className="my-post__button my-post__button--edit">
          수정
        </Link>
        <button type="button" className="my-post__button my-post__button--delete" onClick={() => openModal('delete')}>
          삭제
        </button>
      </div>

      {modal === 'status' && (
        <Modal
          title="게시물 상태 변경"
          confirmLabel="변경하기"
          busy={busy}
          confirmDisabled={nextStatus === (post.status === 'done' ? 'done' : 'active')}
          onConfirm={handleConfirm}
          onClose={closeModal}
        >
          <p className="status-form__post">{post.title}</p>
          <fieldset className="status-form">
            <legend className="status-form__legend">변경할 상태</legend>
            <label className="status-form__option">
              <input type="radio" name="nextStatus" checked={nextStatus === 'active'} onChange={() => setNextStatus('active')} />
              {activeLabel}
            </label>
            <label className="status-form__option">
              <input type="radio" name="nextStatus" checked={nextStatus === 'done'} onChange={() => setNextStatus('done')} />
              찾기 완료
            </label>
          </fieldset>
          <p className="status-form__note">
            {nextStatus === 'done'
              ? `'찾기 완료'로 바꾸면 홈·검색·지도에서 내려가요. 필요하면 다시 되돌릴 수 있어요.`
              : post.type === 'found'
                ? `'${activeLabel}'으로 바꾸면 홈·검색·지도에 다시 표시되고, 지금부터 30일 동안 게시돼요.`
                : `'${activeLabel}'으로 바꾸면 홈·검색·지도에 다시 표시돼요.`}
          </p>
        </Modal>
      )}

      {modal === 'reactivate' && (
        <Modal title="게시물 재활성화" confirmLabel="재활성화" busy={busy} onConfirm={handleConfirm} onClose={closeModal}>
          <p>
            &lsquo;{post.title}&rsquo; 게시물을 다시 게시할까요?
            <br />
            지금부터 30일 동안 홈·검색·지도에 표시돼요.
          </p>
        </Modal>
      )}

      {modal === 'delete' && (
        <Modal
          title="정말 이 게시물을 삭제하시겠습니까?"
          confirmLabel="삭제하기"
          danger
          busy={busy}
          onConfirm={handleConfirm}
          onClose={closeModal}
        >
          <p>삭제된 게시물은 복구할 수 없습니다.</p>
        </Modal>
      )}
    </>
  );
}
