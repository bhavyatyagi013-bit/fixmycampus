import { initials } from '../utils/format';

const COLORS = ['#2b4c7e', '#7048e8', '#2b8a3e', '#c2255c', '#e8590c', '#1098ad'];

export default function Avatar({ name = '', size = 32 }) {
  const color = COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <span className="fm-avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.38 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
