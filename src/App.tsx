import { Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import RequireAuth from './components/RequireAuth';
import ChatPage from './pages/ChatPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MyPage from './pages/MyPage';
import PostDetailPage from './pages/PostDetailPage';
import PostEditPage from './pages/PostEditPage';
import PostRegisterPage from './pages/PostRegisterPage';
import SignupPage from './pages/SignupPage';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/posts/:id" element={<PostDetailPage />} />
        {/* key: Lost ↔ Found 메뉴를 오갈 때 입력값이 섞이지 않도록 화면을 새로 그림 */}
        <Route
          path="/lost/new"
          element={
            <RequireAuth>
              <PostRegisterPage key="lost" type="lost" />
            </RequireAuth>
          }
        />
        <Route
          path="/found/new"
          element={
            <RequireAuth>
              <PostRegisterPage key="found" type="found" />
            </RequireAuth>
          }
        />
        <Route
          path="/posts/:id/edit"
          element={
            <RequireAuth>
              <PostEditPage />
            </RequireAuth>
          }
        />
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
