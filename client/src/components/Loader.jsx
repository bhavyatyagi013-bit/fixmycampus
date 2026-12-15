import { Spinner } from 'react-bootstrap';

export default function Loader({ full = false }) {
  return (
    <div className={`fm-loader ${full ? 'fm-loader-full' : ''}`} role="status">
      <Spinner animation="border" size={full ? undefined : 'sm'} />
      <span>Loading…</span>
    </div>
  );
}
