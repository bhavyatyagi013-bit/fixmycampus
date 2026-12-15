import { PRIORITY, STATUS, CATEGORY_ICONS } from '../utils/constants';

export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.open;
  return (
    <span className="fm-status" style={{ '--c': s.color }}>
      <i className={`bi ${s.icon}`} /> {s.label}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.Medium;
  return (
    <span className="fm-priority" style={{ '--c': p.color }}>
      <span className="fm-priority-bars" aria-hidden="true">
        {['Low', 'Medium', 'High', 'Critical'].map((lvl, i) => (
          <span key={lvl} className={i <= ['Low', 'Medium', 'High', 'Critical'].indexOf(priority) ? 'on' : ''} />
        ))}
      </span>
      {priority}
    </span>
  );
}

export function CategoryTag({ category }) {
  return (
    <span className="fm-cat">
      <i className={`bi ${CATEGORY_ICONS[category] || 'bi-tag'}`} /> {category}
    </span>
  );
}
