import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../utils/constants';
import Avatar from './Avatar';

export function navFor(role) {
  const items = [{ to: '/', label: 'Dashboard', icon: 'bi-speedometer2' }];
  if (role === 'technician') items.push({ to: '/issues?scope=assigned', label: 'My tasks', icon: 'bi-clipboard-check', match: 'assigned' });
  if (role === 'student' || role === 'staff') items.push({ to: '/issues?scope=mine', label: 'My reports', icon: 'bi-person-lines-fill', match: 'mine' });
  items.push({ to: '/issues', label: 'All issues', icon: 'bi-list-task', match: 'all' });
  items.push({ to: '/issues/new', label: 'Report an issue', icon: 'bi-plus-square' });
  if (role === 'admin') {
    items.push({ to: '/users', label: 'Users', icon: 'bi-people' });
    items.push({ to: '/buildings', label: 'Buildings', icon: 'bi-building' });
  }
  items.push({ to: '/profile', label: 'Profile', icon: 'bi-person-gear' });
  return items;
}

export function Brand() {
  return (
    <div className="fm-brand">
      <span className="fm-brand-mark" aria-hidden="true"><i className="bi bi-wrench-adjustable" /></span>
      <span className="fm-brand-name">FixMy<b>Campus</b></span>
    </div>
  );
}

export default function Sidebar({ onNavigate }) {
  const { user, logout } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const scope = params.get('scope') || 'all';

  return (
    <div className="fm-sidebar-inner">
      <Brand />
      <div className="fm-hazard" aria-hidden="true" />
      <nav className="fm-nav" aria-label="Main">
        {navFor(user?.role).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end
            onClick={onNavigate}
            className={({ isActive }) => {
              // Issue list links share a path; match on ?scope= instead
              const active = item.match
                ? window.location.pathname === '/issues' && scope === item.match
                : isActive;
              return `fm-nav-link ${active ? 'active' : ''}`;
            }}
          >
            <i className={`bi ${item.icon}`} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="fm-sidebar-foot">
        <div className="fm-user">
          <Avatar name={user?.name} size={36} />
          <div className="fm-user-text">
            <strong>{user?.name}</strong>
            <span><i className={`bi ${ROLES[user?.role]?.icon}`} /> {ROLES[user?.role]?.label}</span>
          </div>
        </div>
        <button type="button" className="fm-nav-link fm-logout" onClick={logout}>
          <i className="bi bi-box-arrow-left" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
