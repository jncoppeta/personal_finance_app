import { ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAppStore } from '../store';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { scenarios, activeScenarioId } = useAppStore();
  const activeScenario = scenarios.find(s => s.id === activeScenarioId);

  const navItems = [
    { path: '/', label: 'Dashboard', icon: '📊' },
    { path: '/edit', label: 'Edit Plan', icon: '✏️' },
    { path: '/accounts', label: 'Accounts', icon: '🏦' },
    { path: '/debt', label: 'Debt & Cards', icon: '💳' },
    { path: '/forecast', label: 'Forecasting', icon: '📈' },
    { path: '/changelog', label: 'Changelog', icon: '📝' },
  ];

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="mb-xl">
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Income Planner</h1>
          {activeScenario && (
            <NavLink to="/scenarios" className="text-sm text-muted" style={{ textDecoration: 'none' }}>
              📁 {activeScenario.name}
            </NavLink>
          )}
        </div>

        <nav className="flex flex-col gap-xs">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''}`
              }
              end={item.path === '/'}
            >
              <span style={{ marginRight: '0.5rem' }}>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 'var(--spacing-xl)' }}>
          <NavLink to="/scenarios" className="btn btn-secondary w-full">
            Switch Scenario
          </NavLink>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
