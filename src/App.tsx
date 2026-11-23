import { Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import HomePage from './pages/HomePage';

export default function App() {
  return (
    <>
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* 다른 페이지는 담당자가 추가: /lost/new, /found/new, /posts/:id, /login, /mypage, /chat ... */}
      </Routes>
    </>
  );
}
