interface Props {
  title: string;
  items: Array<{ label: string; value: number }>;
  format?: (value: number) => string;
}

export function BarChart({ title, items, format = (v) => String(v) }: Props) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <section className="panel">
      <h3>{title}</h3>
      {items.length ? (
        <div className="bar-list">
          {items.map((item) => (
            <div className="bar-row" key={item.label}>
              <span title={item.label}>{item.label}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${(item.value / max) * 100}%` }} />
              </div>
              <strong>{format(item.value)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted">No data yet.</p>
      )}
    </section>
  );
}
