import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ChatRoomList from '../components/ChatRoomList';
import ChatWindow from '../components/ChatWindow';
import { useAuth } from '../contexts/AuthContext';
import { ChatError, fetchMyRooms, getOrCreateRoom, leaveRoom, subscribeToMyRooms, type ChatRoom } from '../lib/chat';
import './ChatPage.css';

/**
 * 채팅 (Figma 08_Chat)
 * - /chat            : 대화 목록
 * - /chat/:roomId    : 대화 목록 + 대화창
 * - /chat?post=ID    : 게시물 상세의 '채팅하기' → 방을 열거나 만든 뒤 /chat/:roomId로 이동
 */
export default function ChatPage() {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [openError, setOpenError] = useState('');

  const selectedId = roomId ? Number(roomId) : null;
  const postParam = searchParams.get('post');

  const loadRooms = useCallback(async () => {
    try {
      setRooms(await fetchMyRooms());
      setLoadError('');
    } catch (err) {
      console.error(err);
      setLoadError(err instanceof ChatError ? err.message : '대화 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      setLoading(false);
    }
  }, []);

  // 목록 불러오기 + 방 변경(새 메시지·읽음·새 방) 실시간 반영
  useEffect(() => {
    loadRooms();
    return subscribeToMyRooms(loadRooms);
  }, [loadRooms]);

  // 다른 방을 열면 목록 다시 (방금 만든 방이 목록에 없을 수 있음)
  useEffect(() => {
    if (selectedId === null) return;
    setOpenError('');
    loadRooms();
  }, [selectedId, loadRooms]);

  // 게시물 상세에서 들어온 경우: 방 열기
  useEffect(() => {
    if (!postParam || !user) return;
    const postId = Number(postParam);
    if (!Number.isInteger(postId)) {
      navigate('/chat', { replace: true });
      return;
    }
    let cancelled = false;
    setOpenError('');
    getOrCreateRoom(postId, user.uid)
      .then((id) => !cancelled && navigate(`/chat/${id}`, { replace: true }))
      .catch((err) => {
        console.error(err);
        if (cancelled) return;
        setOpenError(err instanceof ChatError ? err.message : '채팅방을 열지 못했어요. 잠시 후 다시 시도해 주세요.');
        navigate('/chat', { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [postParam, user, navigate]);

  const selectedRoom = rooms.find((r) => r.id === selectedId) ?? null;

  const handleLeave = async () => {
    if (selectedId === null) return;
    await leaveRoom(selectedId);
    setRooms((prev) => prev.filter((r) => r.id !== selectedId)); // 목록에서 바로 빼기
    navigate('/chat', { replace: true });
  };

  let windowContent;
  if (postParam) windowContent = <p className="chat__placeholder">채팅방을 여는 중이에요...</p>;
  else if (selectedId === null) windowContent = <p className="chat__placeholder">왼쪽에서 대화를 선택해 주세요.</p>;
  else if (selectedRoom && user) windowContent = <ChatWindow room={selectedRoom} myUid={user.uid} onLeave={handleLeave} />;
  else if (loading) windowContent = <p className="chat__placeholder">대화를 불러오는 중이에요...</p>;
  else windowContent = <p className="chat__placeholder">대화를 찾을 수 없어요.</p>;

  return (
    <main className="chat">
      <h1 className="chat__title">채팅</h1>
      <p className="chat__desc">분실물 관련 문의를 주고받을 수 있어요.</p>
      {openError && <p className="chat__error">{openError}</p>}

      <div className={`chat__columns ${selectedId !== null ? 'has-room' : ''}`}>
        <aside className="chat__list">
          <h2 className="chat__list-title">대화 목록</h2>
          {loading ? (
            <p className="chat__placeholder">대화 목록을 불러오는 중이에요...</p>
          ) : loadError ? (
            <p className="chat__placeholder">{loadError}</p>
          ) : (
            <ChatRoomList rooms={rooms} selectedId={selectedId} />
          )}
        </aside>

        <div className="chat__window">{windowContent}</div>
      </div>
    </main>
  );
}
