/** 로그인한 사용자 정보 (비밀번호는 절대 담지 않음) */
export interface User {
  id: string; // 로그인 아이디
  nickname: string;
}

export interface SignupInput {
  id: string;
  password: string;
  nickname: string;
}
