export const timeAgo = (date) => {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} day${d > 1 ? 's' : ''} ago`;
  return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

export const fmtDate = (date, withTime = true) =>
  new Date(date).toLocaleString(undefined, withTime
    ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtHours = (h) => {
  if (h == null) return '–';
  if (h < 1) return `${Math.round(h * 60)} min`;
  if (h < 48) return `${Math.round(h)} hrs`;
  return `${Math.round(h / 24)} days`;
};

export const dueText = (dueAt) => {
  const diff = new Date(dueAt).getTime() - Date.now();
  const h = Math.abs(diff) / 3600000;
  const span = h < 48 ? `${Math.max(1, Math.round(h))} hr${Math.round(h) === 1 ? '' : 's'}` : `${Math.round(h / 24)} days`;
  return diff < 0 ? `Overdue by ${span}` : `Due in ${span}`;
};

export const shortDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export const initials = (name = '?') => name.replace(/^(Dr|Prof)\.?\s+/i, '').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
