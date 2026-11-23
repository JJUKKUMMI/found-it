import { Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import RequireAuth from './components/RequireAuth';
import ChatPage from './pages/ChatPage';
import FoundRegisterPage from './pages/FoundRegisterPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MyPage from './pages/MyPage';
import PostDetailPage from './pages/PostDetailPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/posts/:id" element={<PostDetailPage />} />
        <Route
          path="/found/new"
          element={
            <RequireAuth>
              <FoundRegisterPage />
            </RequireAuth>
          }
        />
        {/* 다른 페이지는 담당자가 추가: /lost/new, /posts/:id/edit ... */}
        {/* 회원 전용 화면은 <RequireAuth>로 감싸기 (components/RequireAuth.tsx 참고) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route
          path="/mypage"
          element={
            <RequireAuth>
              <MyPage />
            </RequireAuth>
          }
        />
        <Route
          path="/chat"
          element={
            <RequireAuth>
              <ChatPage />
            </RequireAuth>
          }
        />
        <Route
          path="/chat/:roomId"
          element={
            <RequireAuth>
              <ChatPage />
            </RequireAuth>
          }
        />
      </Routes>
    </>
  );
}
