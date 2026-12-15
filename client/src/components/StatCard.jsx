import { Link } from 'react-router-dom';

export default function StatCard({ label, value, hint, color = '#2b4c7e', icon, to }) {
  const body = (
    <>
      <div className="fm-stat-top">
        <span className="fm-stat-label">{label}</span>
        {icon && <i className={`bi ${icon}`} style={{ color }} />}
      </div>
      <div className="fm-stat-value">{value}</div>
      {hint && <div className="fm-stat-hint">{hint}</div>}
    </>
  );
  return to ? (
    <Link to={to} className="fm-stat fm-stat-link" style={{ '--c': color }}>{body}</Link>
  ) : (
    <div className="fm-stat" style={{ '--c': color }}>{body}</div>
  );
}
