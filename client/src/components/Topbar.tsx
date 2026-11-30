import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../lib/auth';
import type { Theme } from '../lib/theme';
import { Icon } from './Icon';

interface Props {
  theme: Theme;
  onToggleTheme: () => void;
  onHome: () => void;
  onReports: () => void;
  onLogin: () => void;
  onLogout: () => void;
  reportsActive: boolean;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')).toUpperCase() || '?';
}

export function Topbar({ theme, onToggleTheme, onHome, onReports, onLogin, onLogout, reportsActive }: Props) {
  const { user, loading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} aria-label="Career Matrix home">
        <Icon name="brand" />
        Career Matrix
      </button>

      <div className="topbar-actions">
        {user && (
          <button type="button" className={`nav-link ${reportsActive ? 'active' : ''}`} onClick={onReports}>
            <Icon name="reports" />
            <span className="label">My reports</span>
          </button>
        )}

        {!loading && !user && (
          <button type="button" className="btn btn-sm" onClick={onLogin}>
            <Icon name="user" />
            Log in
          </button>
        )}

        {user && (
          <div className="user-menu" ref={menuRef}>
            <button
              type="button"
              className="user-trigger"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span className="avatar">{initials(user.name)}</span>
              <span className="name">{user.name.split(' ')[0]}</span>
            </button>
            {menuOpen && (
              <div className="menu" role="menu">
                <div className="menu-head">
                  <div className="who">{user.name}</div>
                  <div className="email">{user.email}</div>
                </div>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onReports(); }}>
                  <Icon name="reports" /> My reports
                </button>
                <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onLogout(); }}>
                  <Icon name="logout" /> Log out
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  );
}
