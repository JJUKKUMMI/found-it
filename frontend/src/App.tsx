import { Navigate, Route, Routes } from 'react-router-dom'
import AppHeader from './components/common/AppHeader'
import FoundCreatePage from './features/posts/pages/FoundCreatePage'

/**
 * 라우트 모음
 * - /found/new, /lost/new, /posts/:id ... : feature/posts
 * - 홈, 인증, 채팅 라우트는 각 담당 브랜치에서 추가
 */
export default function App() {
  return (
    <div className="min-h-screen bg-page">
      <AppHeader />
      <Routes>
        <Route path="/found/new" element={<FoundCreatePage />} />
        <Route path="*" element={<Navigate to="/found/new" replace />} />
      </Routes>
    </div>
  )
}
