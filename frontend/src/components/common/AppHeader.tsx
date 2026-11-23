import { Link, NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: '홈' },
  { to: '/lost/new', label: 'I Lost It.' },
  { to: '/found/new', label: 'I Found It.' },
  { to: '/chat', label: '채팅' },
]

/** 상단 공통 네비게이션 바 (모든 페이지 공통) */
export default function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="flex h-[70px] items-center px-6 lg:px-10">
        <Link to="/" className="text-[26px] font-bold tracking-tight text-primary">
          Found It.
        </Link>

        <nav className="ml-12 hidden items-center gap-[72px] md:flex lg:ml-[188px]">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              className="text-[15px] text-gray-800 transition-colors hover:text-primary"
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <Link
          to="/mypage"
          className="ml-auto flex h-10 items-center rounded-md bg-primary px-6 text-sm font-medium text-white hover:bg-primary-dark"
        >
          마이페이지
        </Link>
      </div>
    </header>
  )
}
