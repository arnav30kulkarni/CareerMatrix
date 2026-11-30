import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../lib/auth';
import type { Theme } from '../lib/theme';
import { Icon } from './Icon';
import { ease } from './ui';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  onHome: () => void;
  onReports: () => void;
  onLogin: () => void;
  onLogout: () => void;
  active: 'home' | 'reports' | 'other';
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase() || '?';
}

export function Topbar({ theme, onToggleTheme, onHome, onReports, onLogin, onLogout, active }: Props) {
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: globalThis.MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const navItem = (key: 'home' | 'reports', label: string, icon: 'brand' | 'reports', onClick: () => void) => (
    <button type="button" className={`nav-link nav-${key}`} aria-current={active === key ? 'page' : undefined} onClick={onClick}>
      {active === key && <motion.span layoutId="nav-pill" className="pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
      {icon === 'reports' && <Icon name="reports" />}
      <span className="label">{label}</span>
    </button>
  );

  return (
    <motion.header className="topbar" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease }}>
      <button type="button" className="brand" onClick={onHome} aria-label="Career Matrix home">
        <span className="brand-mark"><Icon name="brand" /></span>
        Career Matrix
      </button>

      <nav className="nav" aria-label="Main">
        {user && navItem('home', 'Home', 'brand', onHome)}
        {user && navItem('reports', 'My reports', 'reports', onReports)}

        {!loading && !user && (
          <button type="button" className="btn btn-sm btn-primary" onClick={onLogin}>
            Log in
          </button>
        )}

        {user && (
          <div style={{ position: 'relative' }} ref={menuRef}>
            <button type="button" className="user-trigger" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
              <span className="avatar">{initials(user.name)}</span>
              <span className="name">{user.name.split(' ')[0]}</span>
            </button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  className="menu"
                  role="menu"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ duration: 0.18, ease }}
                  style={{ transformOrigin: 'top right' }}
                >
                  <div className="menu-head">
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</div>
                    <div className="email">{user.email}</div>
                  </div>
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onReports(); }}>
                    <Icon name="reports" /> My reports
                  </button>
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }}>
                    <Icon name="logout" /> Log out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={theme}
              style={{ display: 'grid' }}
              initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.25, ease }}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </motion.span>
          </AnimatePresence>
        </button>
      </nav>
    </motion.header>
  );
}
