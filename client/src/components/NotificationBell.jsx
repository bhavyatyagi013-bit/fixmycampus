import { useCallback, useEffect, useState } from 'react';
import { Dropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { timeAgo } from '../utils/format';

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const navigate = useNavigate();

  const load = useCallback(() => {
    api.get('/notifications').then((r) => setData(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // poll every 30 s
    return () => clearInterval(t);
  }, [load]);

  const open = async (n) => {
    if (!n.read) await api.post(`/notifications/${n._id}/read`).catch(() => {});
    load();
    if (n.issue) navigate(`/issues/${n.issue}`);
  };

  const readAll = async () => {
    await api.post('/notifications/read-all').catch(() => {});
    load();
  };

  return (
    <Dropdown align="end" onToggle={(show) => show && load()}>
      <Dropdown.Toggle as="button" className="fm-icon-btn fm-no-caret position-relative" aria-label={`Notifications, ${data.unread} unread`}>
        <i className="bi bi-bell" />
        {data.unread > 0 && <span className="fm-bell-count">{data.unread > 9 ? '9+' : data.unread}</span>}
      </Dropdown.Toggle>
      <Dropdown.Menu className="fm-notif-menu">
        <div className="fm-notif-head">
          <strong>Notifications</strong>
          {data.unread > 0 && <button type="button" className="btn btn-link btn-sm p-0" onClick={readAll}>Mark all as read</button>}
        </div>
        <div className="fm-notif-list">
          {data.items.length === 0 && <div className="fm-notif-empty">No notifications yet</div>}
          {data.items.map((n) => (
            <Dropdown.Item key={n._id} as="button" className={`fm-notif ${n.read ? '' : 'is-unread'}`} onClick={() => open(n)}>
              <span className="fm-notif-title">{n.title}</span>
              {n.message && <span className="fm-notif-msg">{n.message}</span>}
              <span className="fm-notif-time">{timeAgo(n.createdAt)}</span>
            </Dropdown.Item>
          ))}
        </div>
      </Dropdown.Menu>
    </Dropdown>
  );
}
