export default function EmptyState({ icon = 'bi-inbox', title, text, action }) {
  return (
    <div className="fm-empty">
      <i className={`bi ${icon}`} />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}
