import { Brand } from '../components/Sidebar';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="fm-auth">
      <div className="fm-auth-art d-none d-lg-flex">
        <Brand />
        <div>
          <h2>See something broken on campus? Report it in a minute.</h2>
          <p>Students and staff log issues with a photo and location. The estate office assigns a technician, and you can follow every step until it’s fixed.</p>
        </div>
        <div className="fm-auth-tickets" aria-hidden="true">
          <div className="fm-ticket-demo is-back">
            <span className="fm-ticket-id">FMC-0041</span>
            <strong>Water cooler not cooling</strong>
            <small>Cafeteria, ground floor</small>
            <span className="fm-stamp" style={{ '--c': '#2b8a3e' }}>Resolved</span>
          </div>
          <div className="fm-ticket-demo">
            <span className="fm-ticket-id">FMC-0042</span>
            <strong>Ceiling fan not working</strong>
            <small>Boys Hostel A, room 304</small>
            <span className="fm-stamp" style={{ '--c': '#1c7ed6' }}>In progress</span>
          </div>
        </div>
      </div>
      <div className="fm-auth-form">
        <div className="fm-auth-card">
          <div className="d-lg-none mb-4"><Brand /></div>
          <h1>{title}</h1>
          <p className="text-body-secondary mb-4">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
