import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ShieldCheck, TrendingUp } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { routes } from '../../app/routes';

interface Props {
  businessName: string;
  children: ReactNode;
}

export function Layout({ businessName, children }: Props) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(
    () => {
      try {
        return localStorage.getItem('profitpilot-sidebar-collapsed') === 'true';
      } catch {
        return false;
      }
    },
  );
  const active = routes.find((item) => item.path === location.pathname) ?? routes[0];

  const toggleSidebar = () => {
    setCollapsed((current) => {
      try {
        localStorage.setItem('profitpilot-sidebar-collapsed', String(!current));
      } catch {
        // Some embedded file viewers block local storage.
      }
      return !current;
    });
  };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <aside className="sidebar" aria-label="Application sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <TrendingUp size={24} strokeWidth={2.6} />
          </div>
          <div className="brand-copy">
            <strong>ProfitPilot BD</strong>
            <span>{businessName}</span>
          </div>
          <button
            type="button"
            className="collapse-button"
            onClick={toggleSidebar}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {routes.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/'}
                className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <footer className="sidebar-footer">
          <span>Created by</span>
          <strong>DARK IBRAHIM</strong>
          <small>Know Your Profit. Control Your Business.</small>
          <a href="https://t.me/Hunter_1B4H14" target="_blank" rel="noreferrer">
            Telegram @Hunter_1B4H14
          </a>
        </footer>
      </aside>

      <main className="main" id="main-content" tabIndex={-1}>
        <header className="topbar">
          <div className="min-w-0">
            <span className="eyebrow">ProfitPilot BD</span>
            <h1>{active?.label}</h1>
          </div>
          <div className="privacy-badge">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Private local data</span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
