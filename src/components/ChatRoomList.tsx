import { Link } from 'react-router-dom';
import { partnerRoleLabel, type ChatRoom } from '../lib/chat';
import './ChatRoomList.css';

/** 오늘이면 '14:05', 아니면 '11.08' */
function listTime(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return `${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

interface Props {
  rooms: ChatRoom[];
  selectedId: number | null;
}

/** 대화 목록 (Figma 08_Chat 왼쪽) */
export default function ChatRoomList({ rooms, selectedId }: Props) {
  if (rooms.length === 0) {
    return <p className="room-list__empty">아직 대화가 없어요. 게시물 상세에서 채팅을 시작해 보세요.</p>;
  }

  return (
    <ul className="room-list">
      {rooms.map((room) => {
        const role = partnerRoleLabel(room);
        return (
          <li key={room.id}>
            <Link to={`/chat/${room.id}`} className={`room-list__item ${room.id === selectedId ? 'is-active' : ''}`}>
              <div className="room-list__top">
                <span className="room-list__name">
                  {role && <span className="room-list__role">{role}</span>}
                  {room.partnerNickname}
                </span>
                <span className="room-list__time">{listTime(room.lastMessageAt ?? room.createdAt)}</span>
              </div>
              <p className="room-list__post">{room.postTitle}</p>
              <div className="room-list__bottom">
                <p className="room-list__preview">{room.lastMessage ?? '아직 메시지가 없어요.'}</p>
                {room.unreadCount > 0 && room.id !== selectedId && (
                  <span className="room-list__unread">{room.unreadCount > 99 ? '99+' : room.unreadCount}</span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
