export default function StatCard({
  label,
  value,
  suffix,
  icon,
}: {
  label: string;
  value: number | string;
  suffix?: string;
  icon?: string;
}) {
  return (
    <div className="card p-6 flex flex-col gap-1">
      <div className="flex items-center gap-2 text-text-secondary text-sm">
        {icon && <span aria-hidden>{icon}</span>}
        <span>{label}</span>
      </div>
      <div className="font-mono text-3xl font-bold text-primary">
        {value}
        {suffix && <span className="text-lg text-text-secondary ml-1">{suffix}</span>}
      </div>
    </div>
  );
}
