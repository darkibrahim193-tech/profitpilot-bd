interface Props {
  label: string;
  value: string;
  hint?: string;
  tone?: 'green' | 'blue' | 'red' | 'amber';
}

export function StatCard({ label, value, hint, tone = 'blue' }: Props) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {hint ? <small>{hint}</small> : null}
    </article>
  );
}
