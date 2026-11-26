import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import FoundItLogo from './FoundItLogo';
import './Header.css';

const menus = [
  { to: '/', label: '홈' },
  { to: '/lost/new', label: 'I Lost It.' },
  { to: '/found/new', label: 'I Found It.' },
  { to: '/chat', label: '채팅' },
];

export default function Header() {
  const { user } = useAuth();

  return (
    <header className="header">
      <nav className="nav">
        <Link to="/" className="nav__logo" aria-label="Found It. 홈">
          <FoundItLogo className="nav__logo-img" title="" />
        </Link>

        <ul className="nav__menu">
          {menus.map((m) => (
            <li key={m.to}>
              {/* 채팅은 /chat/:roomId에서도 선택 상태로 보이도록 end 제외 */}
              <NavLink to={m.to} end={m.to !== '/chat'} className="nav__link">
                {m.label}
              </NavLink>
            </li>
          ))}
        </ul>

        {user ? (
          <Link to="/mypage" className="nav__button">마이페이지</Link>
        ) : (
          <Link to="/login" className="nav__button">로그인</Link>
        )}
      </nav>
    </header>
  );
}
