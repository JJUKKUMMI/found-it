import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Modal from './Modal';
import {
  ChatError,
  MESSAGE_MAX_LENGTH,
  fetchMessages,
  markRoomRead,
  mergeMessages,
  partnerRoleLabel,
  sendMessage,
  subscribeToRoom,
  type ChatMessage,
  type ChatRoom,
} from '../lib/chat';
import './ChatWindow.css';

/** ISO 시각 → '14:05' */
const messageTime = (value: string) =>
  new Date(value).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** ISO 시각 → '2026년 11월 23일' (날짜가 바뀌는 곳에 구분선) */
const dayLabel = (value: string) =>
  new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

interface Props {
  room: ChatRoom;
  myUid: string;
  /** 나가기 확인 후 호출. 실패하면 throw */
  onLeave: () => Promise<void>;
}

/** 대화창 (Figma 08_Chat 오른쪽) */
export default function ChatWindow({ room, myUid, onLeave }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const roomId = room.id;

  // 방을 열면: 메시지 불러오기 + 읽음 처리 + 새 메시지 구독
  useEffect(() => {
    let cancelled = false;
    setMessages([]);
    setLoading(true);
    setLoadError('');
    setSendError('');
    setText('');

    const read = () => markRoomRead(roomId).catch(console.error);

    fetchMessages(roomId)
      .then((loaded) => !cancelled && setMessages((prev) => mergeMessages(loaded, prev)))
      .catch((err) => {
        console.error(err);
        if (!cancelled) setLoadError('메시지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      })
      .finally(() => !cancelled && setLoading(false));
    read();

    const unsubscribe = subscribeToRoom(roomId, (message) => {
      setMessages((prev) => mergeMessages(prev, [message]));
      if (message.senderId !== myUid) read(); // 보고 있는 방에 온 메시지는 바로 읽음 처리
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [roomId, myUid]);

  // 새 메시지가 생기면 맨 아래로
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, loading]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    setSendError('');
    try {
      const sent = await sendMessage(roomId, text);
      setMessages((prev) => mergeMessages(prev, [sent]));
      setText('');
    } catch (err) {
      console.error(err);
      setSendError(err instanceof ChatError ? err.message : '메시지를 보내지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setSending(false);
    }
  };

  const closeLeave = useCallback(() => setLeaveOpen(false), []);

  const handleLeave = async () => {
    setLeaving(true);
    try {
      await onLeave();
      // 성공하면 부모가 /chat으로 이동하면서 이 화면이 사라짐
    } catch (err) {
      console.error(err);
      alert('채팅방을 나가지 못했어요. 잠시 후 다시 시도해 주세요.');
      setLeaving(false);
    }
  };

  const role = partnerRoleLabel(room);
  const partnerReadAt = room.partnerLastReadAt ? new Date(room.partnerLastReadAt) : null;

  return (
    <section className="chat-window">
      <header className="chat-window__head">
        <div className="chat-window__head-text">
          <p className="chat-window__partner">
            {role && <span className="chat-window__role">{role}</span>}
            {room.partnerNickname}
          </p>
          <p className="chat-window__post">
            {room.postDeleted ? (
              room.postTitle
            ) : (
              <Link to={`/posts/${room.postId}`}>{room.postTitle}</Link>
            )}{' '}
            관련 대화
          </p>
        </div>
        <button type="button" className="chat-window__leave" onClick={() => setLeaveOpen(true)}>
          나가기
        </button>
      </header>

      {leaveOpen && (
        <Modal
          title="채팅방을 나가시겠어요?"
          confirmLabel="나가기"
          danger
          busy={leaving}
          onConfirm={handleLeave}
          onClose={closeLeave}
        >
          대화 목록에서 사라져요. 상대방이 새 메시지를 보내면 다시 나타나요.
        </Modal>
      )}

      {room.postDeleted && (
        <p className="chat-window__notice">삭제된 게시물의 대화예요. 대화는 계속 이어갈 수 있어요.</p>
      )}

      <div className="chat-window__messages" ref={listRef}>
        {loading && <p className="chat-window__message">메시지를 불러오는 중이에요...</p>}
        {!loading && loadError && <p className="chat-window__message">{loadError}</p>}
        {!loading && !loadError && messages.length === 0 && (
          <p className="chat-window__message">첫 메시지를 보내 대화를 시작해 보세요.</p>
        )}

        {messages.map((m, i) => {
          const mine = m.senderId === myUid;
          const newDay = i === 0 || dayLabel(messages[i - 1].createdAt) !== dayLabel(m.createdAt);
          const read = mine && !!partnerReadAt && new Date(m.createdAt) <= partnerReadAt;
          return (
            <div key={m.id}>
              {newDay && <p className="chat-window__day">{dayLabel(m.createdAt)}</p>}
              <div className={`bubble ${mine ? 'bubble--mine' : 'bubble--theirs'}`}>
                <p className="bubble__text">{m.content}</p>
                <span className="bubble__meta">
                  {read && <span className="bubble__read">읽음</span>}
                  {messageTime(m.createdAt)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <form className="chat-window__form" onSubmit={handleSubmit}>
        {sendError && <p className="chat-window__error">{sendError}</p>}
        <div className="chat-window__input-row">
          <input
            className="chat-window__input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="메시지를 입력하세요"
            maxLength={MESSAGE_MAX_LENGTH}
          />
          <button
            type="submit"
            className="chat-window__send"
            disabled={sending || !text.trim()}
            aria-label="전송"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m22 2-7 20-4-9-9-4Z" />
              <path d="M22 2 11 13" />
            </svg>
          </button>
        </div>
      </form>
    </section>
  );
}
