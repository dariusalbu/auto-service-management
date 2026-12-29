import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Wrench,
  ShoppingCart,
  Boxes,
  Search,
  Home,
  Store,
  MapPin,
} from 'lucide-react';
import { ApiError, partsApi } from '../api/client';
import { useCart } from '../context/CartContext';

type BackendStatus = 'checking' | 'online' | 'error' | 'offline';

export function Layout() {
  const navigate = useNavigate();
  const { itemCount } = useCart();
  const [backendStatus, setBackendStatus] = useState<BackendStatus>('checking');
  const [headerQuery, setHeaderQuery] = useState('');

  useEffect(() => {
    let active = true;
    partsApi
      .getAll()
      .then(() => {
        if (active) setBackendStatus('online');
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError) {
          setBackendStatus('error');
        } else {
          setBackendStatus('offline');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleHeaderSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    if (q) {
      navigate(`/parts?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/parts');
    }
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
              placeholder="Search brake pads, filters, batteries, brands or SKU..."
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
            />
            <button type="submit" className="topbar-search-btn">
              <Search size={14} />
              Search
            </button>
          </form>

          <div className="topbar-actions">
            <Link to="/orders" className="btn btn-outline-primary">
              <ShoppingCart size={15} />
              <span>Cart</span>
              {itemCount > 0 && <span className="nav-badge">{itemCount}</span>}
            </Link>
            <Link to="/inventory" className="btn btn-primary">
              <Boxes size={15} />
              <span>Stock</span>
            </Link>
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
                Home
              </NavLink>
              <NavLink
                to="/parts"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Store size={15} />
                Buy Parts
              </NavLink>
              <NavLink
                to="/inventory"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <Boxes size={15} />
                Inventory
              </NavLink>
              <NavLink
                to="/locations"
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                <MapPin size={15} />
                Service Locations
              </NavLink>
            </nav>

            <span className="status-pill">
              <span
                className={`status-dot ${
                  backendStatus === 'online'
                    ? 'online'
                    : backendStatus === 'offline' || backendStatus === 'error'
                      ? 'offline'
                      : ''
                }`}
              />
              {backendStatus === 'online'
                ? 'API Online (:8080)'
                : backendStatus === 'error'
                  ? 'API Error (:8080)'
                  : backendStatus === 'offline'
                    ? 'Backend Offline'
                    : 'Checking...'}
            </span>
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
          <span>AutoService Parts Marketplace &amp; Stock Console</span>
          <span>Spring Boot + PostgreSQL · React + Vite</span>
        </div>
      </footer>
    </div>
  );
}
