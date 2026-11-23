import { Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import FoundRegisterPage from './pages/FoundRegisterPage';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/found/new" element={<FoundRegisterPage />} />
        {/* 다른 페이지는 담당자가 추가: /lost/new, /found/new, /posts/:id, /login, /mypage, /chat ... */}
      </Routes>
    </>
  );
}
