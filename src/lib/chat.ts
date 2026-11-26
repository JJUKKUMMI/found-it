/**
 * 1:1 채팅 (Supabase + Realtime)
 * 표 구조·접근 규칙: supabase/sql/002_chat.sql
 *
 * - 게시물 1개당 문의자별 방 1개. 참여자(작성자·문의자)는 DB가 정함
 * - 새 메시지·읽음 변경은 Realtime(postgres_changes)으로 받음. RLS 때문에 참여자에게만 전달됨
 * - 삭제된 게시물에는 새 방을 만들 수 없지만, 이미 있던 방에서는 대화를 계속할 수 있음
 * - 나가기: 내 목록에서만 숨김. 상대가 새 메시지를 보내거나 내가 상세에서 다시 채팅하면 다시 보임
 */
import type { PostType } from '../types/post';
import { supabase } from './supabase';

export const MESSAGE_MAX_LENGTH = 1000;

export type ChatRole = 'owner' | 'inquirer';

export interface ChatRoom {
  id: number;
  postId: number;
  postTitle: string;
  postType: PostType | null; // 삭제된 글이면 null (RLS로 안 보임)
  postDeleted: boolean;
  myRole: ChatRole; // owner: 내가 게시물 작성자, inquirer: 내가 문의한 사람
  partnerId: string;
  partnerNickname: string;
  partnerLastReadAt: string | null; // 상대가 마지막으로 읽은 시각 (읽음 표시용)
  createdAt: string;
  lastMessageAt: string | null;
  lastMessage: string | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  roomId: number;
  senderId: string;
  content: string;
  createdAt: string;
}

interface ChatRoomRow {
  id: number;
  post_id: number;
  post_title: string | null;
  post_type: PostType | null;
  post_status: string | null;
  my_role: ChatRole;
  partner_id: string;
  partner_nickname: string | null;
  partner_last_read_at: string | null;
  created_at: string;
  last_message_at: string | null;
  last_message: string | null;
  unread_count: number;
}

interface ChatMessageRow {
  id: number;
  room_id: number;
  sender_id: string;
  content: string;
  created_at: string;
}

export class ChatError extends Error {}

function requireSupabase() {
  if (!supabase) throw new ChatError('.env에 Supabase 키가 없어 채팅을 이용할 수 없어요.');
  return supabase;
}

function toRoom(row: ChatRoomRow): ChatRoom {
  const postDeleted = row.post_title === null || row.post_status === 'deleted';
  return {
    id: row.id,
    postId: row.post_id,
    postTitle: row.post_title ?? '삭제된 게시물',
    postType: row.post_type,
    postDeleted,
    myRole: row.my_role,
    partnerId: row.partner_id,
    partnerNickname: row.partner_nickname ?? '알 수 없음',
    partnerLastReadAt: row.partner_last_read_at,
    createdAt: row.created_at,
    lastMessageAt: row.last_message_at,
    lastMessage: row.last_message,
    unreadCount: row.unread_count,
  };
}

function toMessage(row: ChatMessageRow): ChatMessage {
  return {
    id: row.id,
    roomId: row.room_id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at,
  };
}

/** DB 트리거가 보낸 안내 문구는 그대로 보여 줌 */
function toChatError(error: { message: string }) {
  const known = ['본인 게시물', '삭제된 게시물', '게시물을 찾을 수 없습니다'];
  if (known.some((text) => error.message.includes(text))) return new ChatError(error.message);
  return error;
}

/** 상대 역할 문구 (예: '습득자'). Found 글은 작성자가 습득자, Lost 글은 작성자가 분실자 */
export function partnerRoleLabel(room: ChatRoom) {
  if (!room.postType) return '';
  const partnerIsOwner = room.myRole === 'inquirer';
  const ownerLabel = room.postType === 'found' ? '습득자' : '분실자';
  const inquirerLabel = room.postType === 'found' ? '분실자' : '습득자';
  return partnerIsOwner ? ownerLabel : inquirerLabel;
}

/** 게시물 채팅방 열기: 이미 있으면 그 방, 없으면 새로 만듦. 방 id 반환 */
export async function getOrCreateRoom(postId: number, uid: string): Promise<number> {
  const sb = requireSupabase();

  const findExisting = async () => {
    const { data, error } = await sb
      .from('chat_rooms')
      .select('id')
      .eq('post_id', postId)
      .eq('inquirer_id', uid)
      .maybeSingle();
    if (error) throw error;
    return (data as { id: number } | null)?.id ?? null;
  };

  const existing = await findExisting();
  if (existing !== null) {
    // 전에 나간 방이면 다시 목록에 보이도록
    const { error } = await sb.rpc('rejoin_chat_room', { p_room_id: existing });
    if (error) throw error;
    return existing;
  }

  const { data, error } = await sb.from('chat_rooms').insert({ post_id: postId }).select('id').single();
  if (error) {
    // 동시에 두 번 만들려고 한 경우 (unique 위반) → 먼저 만들어진 방 사용
    if (error.code === '23505') {
      const created = await findExisting();
      if (created !== null) return created;
    }
    throw toChatError(error);
  }
  return (data as { id: number }).id;
}

/** 내가 참여한 대화 목록 (최근 대화순) */
export async function fetchMyRooms(): Promise<ChatRoom[]> {
  const { data, error } = await requireSupabase().from('my_chat_rooms').select('*');
  if (error) throw error;
  return (data as ChatRoomRow[])
    .map(toRoom)
    .sort((a, b) => (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt));
}

/** 방의 메시지 (오래된 순) */
export async function fetchMessages(roomId: number): Promise<ChatMessage[]> {
  const { data, error } = await requireSupabase()
    .from('chat_messages')
    .select('id, room_id, sender_id, content, created_at')
    .eq('room_id', roomId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;
  return (data as ChatMessageRow[]).map(toMessage);
}

/** 메시지 보내기. 등록된 메시지를 돌려줌 (Realtime으로도 같은 메시지가 오므로 id로 중복 제거할 것) */
export async function sendMessage(roomId: number, content: string): Promise<ChatMessage> {
  const text = content.trim();
  if (!text) throw new ChatError('메시지를 입력해 주세요.');
  if (text.length > MESSAGE_MAX_LENGTH) throw new ChatError(`메시지는 ${MESSAGE_MAX_LENGTH}자까지 보낼 수 있어요.`);

  const { data, error } = await requireSupabase()
    .from('chat_messages')
    .insert({ room_id: roomId, content: text })
    .select('id, room_id, sender_id, content, created_at')
    .single();
  if (error) throw toChatError(error);
  return toMessage(data as ChatMessageRow);
}

/** 이 방을 지금까지 읽은 것으로 표시 */
export async function markRoomRead(roomId: number) {
  const { error } = await requireSupabase().rpc('mark_room_read', { p_room_id: roomId });
  if (error) throw error;
}

/**
 * 채팅방 나가기: 내 대화 목록에서 숨김 (방·메시지는 지우지 않음)
 * 상대가 그 뒤에 메시지를 보내면 목록에 다시 나타남
 */
export async function leaveRoom(roomId: number) {
  const { error } = await requireSupabase().rpc('leave_chat_room', { p_room_id: roomId });
  if (error) throw error;
}

/** 두 메시지 목록을 id 기준으로 합침 (불러오기 중에 Realtime으로 먼저 온 메시지 보존) */
export function mergeMessages(a: ChatMessage[], b: ChatMessage[]) {
  const byId = new Map<number, ChatMessage>();
  [...a, ...b].forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id - y.id);
}

// StrictMode에서 구독·해제가 빠르게 반복될 때 같은 이름 채널이 재사용되지 않도록 번호를 붙임
let channelSeq = 0;

/** 방의 새 메시지 구독. 해제 함수를 반환 */
export function subscribeToRoom(roomId: number, onMessage: (message: ChatMessage) => void) {
  if (!supabase) return () => {};
  const sb = supabase;
  const channel = sb
    .channel(`chat-room-${roomId}-${++channelSeq}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `room_id=eq.${roomId}` },
      (payload) => onMessage(toMessage(payload.new as ChatMessageRow)),
    )
    .subscribe();
  return () => {
    sb.removeChannel(channel);
  };
}

/** 내 방 변경(새 방, 새 메시지, 읽음) 구독 → 목록 다시 불러오기용. 해제 함수를 반환 */
export function subscribeToMyRooms(onChange: () => void) {
  if (!supabase) return () => {};
  const sb = supabase;
  const channel = sb
    .channel(`chat-rooms-${++channelSeq}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_rooms' }, () => onChange())
    .subscribe();
  return () => {
    sb.removeChannel(channel);
  };
}
