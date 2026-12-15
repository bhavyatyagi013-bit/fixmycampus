export default function Panel({ title, subtitle, action, children, className = '', bodyClass = '' }) {
  return (
    <section className={`fm-panel ${className}`}>
      {(title || action) && (
        <header className="fm-panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={`fm-panel-body ${bodyClass}`}>{children}</div>
    </section>
  );
}
