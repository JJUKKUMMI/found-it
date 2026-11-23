import { useEffect, type ReactNode } from 'react';
import './Modal.css';

interface ModalProps {
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  /** 삭제처럼 되돌릴 수 없는 동작이면 빨간 버튼 */
  danger?: boolean;
  busy?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** 가운데 확인 팝업 (Figma 07_MyPage_Status) */
export default function Modal({
  title,
  children,
  confirmLabel,
  danger,
  busy,
  confirmDisabled,
  onConfirm,
  onClose,
}: ModalProps) {
  // Esc로 닫기
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  return (
    <div className="modal-backdrop" onClick={() => !busy && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="modal-title" className="modal__title">
          {title}
        </h2>
        {children && <div className="modal__body">{children}</div>}
        <div className="modal__actions">
          <button type="button" className="modal__button modal__button--cancel" disabled={busy} onClick={onClose}>
            취소
          </button>
          <button
            type="button"
            autoFocus
            className={`modal__button ${danger ? 'modal__button--danger' : 'modal__button--confirm'}`}
            disabled={busy || confirmDisabled}
            onClick={onConfirm}
          >
            {busy ? '처리 중...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
