export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="fm-page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="fm-page-actions">{children}</div>}
    </div>
  );
}
