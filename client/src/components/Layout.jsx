import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import Sidebar, { Brand } from './Sidebar';
import NotificationBell from './NotificationBell';

export default function Layout() {
  const [open, setOpen] = useState(false);
  useLocation(); // re-render the sidebar when the URL (incl. ?scope=) changes

  return (
    <div className="fm-shell">
      <aside className="fm-sidebar d-none d-lg-flex"><Sidebar /></aside>

      <Offcanvas show={open} onHide={() => setOpen(false)} className="fm-offcanvas" aria-label="Navigation">
        <Offcanvas.Body className="p-0 d-flex"><Sidebar onNavigate={() => setOpen(false)} /></Offcanvas.Body>
      </Offcanvas>

      <div className="fm-main">
        <header className="fm-topbar">
          <button type="button" className="fm-icon-btn d-lg-none" onClick={() => setOpen(true)} aria-label="Open menu"><i className="bi bi-list" /></button>
          <div className="d-lg-none"><Brand /></div>
          <div className="ms-auto d-flex align-items-center gap-2">
            <Link to="/issues/new" className="btn btn-accent btn-sm d-none d-sm-inline-flex align-items-center gap-1">
              <i className="bi bi-plus-lg" /> Report issue
            </Link>
            <NotificationBell />
          </div>
        </header>
        <main className="fm-content"><Outlet /></main>
      </div>

      <Link to="/issues/new" className="fm-fab d-sm-none" aria-label="Report an issue"><i className="bi bi-plus-lg" /></Link>
    </div>
  );
}
