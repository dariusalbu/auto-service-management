import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Wrench,
  ShoppingCart,
  Boxes,
  Search,
  Home,
  Store,
  MapPin,
  LogIn,
  LogOut,
  Users,
  ClipboardList,
  UserCircle2,
  Globe,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useI18n } from '../context/I18nContext';
import { LANGUAGES, type Language } from '../i18n/translations';

export function Layout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, isEmployee, logout } = useAuth();
  const { itemCount } = useCart();
  const { lang, setLang, t, tRole } = useI18n();
  const [headerQuery, setHeaderQuery] = useState('');

  const handleHeaderSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    if (q) {
      navigate(`/parts?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/parts');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-main">
          <Link to="/" className="brand-link">
            <span className="brand-icon">
              <Wrench size={19} strokeWidth={2.3} />
            </span>
            <span className="brand-title">
              Auto<span>Service</span>
            </span>
          </Link>

          <form className="topbar-search" onSubmit={handleHeaderSearch}>
            <input
              type="text"
              className="topbar-search-input"
              placeholder={t('nav.searchPlaceholder')}
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
            />
            <button type="submit" className="topbar-search-btn">
              <Search size={14} />
              {t('nav.search')}
            </button>
          </form>

          <div className="topbar-actions">
            <label
              className="status-pill"
              style={{ cursor: 'pointer', padding: '5px 10px' }}
              title="Language"
            >
              <Globe size={14} />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label="Language"
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                {LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.short} · {item.label}
                  </option>
                ))}
              </select>
            </label>

            {isAuthenticated && user ? (
              <>
                <Link to="/orders" className="btn btn-outline-primary">
                  <ShoppingCart size={15} />
                  <span>{t('nav.cart')}</span>
                  {itemCount > 0 && <span className="nav-badge">{itemCount}</span>}
                </Link>
                <span className="status-pill" title={user.email}>
                  <UserCircle2 size={15} />
                  <span>
                    {user.firstName} ({tRole(user.role)})
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void handleLogout()}
                  title={t('nav.signOut')}
                >
                  <LogOut size={14} />
                  {t('nav.signOut')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline-primary">
                  <LogIn size={15} />
                  <span>{t('nav.signIn')}</span>
                </Link>
                <Link to="/register" className="btn btn-primary">
                  <span>{t('nav.register')}</span>
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="subnav-bar">
          <div className="subnav-inner">
            <nav className="topbar-nav" aria-label="Main navigation">
              <NavLink
                to="/"
                end
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Home size={15} />
                {t('nav.home')}
              </NavLink>
              <NavLink
                to="/parts"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Store size={15} />
                {t('nav.buyParts')}
              </NavLink>
              <NavLink
                to="/locations"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <MapPin size={15} />
                {t('nav.locations')}
              </NavLink>
              {isEmployee && (
                <>
                  <NavLink
                    to="/inventory"
                    className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                  >
                    <Boxes size={15} />
                    {t('nav.inventory')}
                  </NavLink>
                  <NavLink to="/orders?tab=staff" className="nav-link">
                    <ClipboardList size={15} />
                    {t('nav.clientOrders')}
                  </NavLink>
                </>
              )}
              {isAdmin && (
                <NavLink
                  to="/admin/users"
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <Users size={15} />
                  {t('nav.users')}
                </NavLink>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="page-container">
          <Outlet />
        </div>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>{t('footer.brand')}</span>
        </div>
      </footer>
    </div>
  );
}
