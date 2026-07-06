import Icon, { type IconName } from './Icon';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: IconName;
  loading?: boolean;
  error?: boolean;
  hint?: string;
  disabled?: boolean;
}

export default function StatCard({
  label,
  value,
  icon,
  loading = false,
  error = false,
  hint,
  disabled = false,
}: StatCardProps) {
  return (
    <div
      className={`rounded-md border p-5 shadow-sm ${
        disabled ? 'border-stone-200 bg-stone-50' : 'border-stone-200 bg-white'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-md ${
            disabled
              ? 'bg-stone-100 text-stone-400'
              : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p
        className={`mt-3 text-3xl font-bold ${
          disabled ? 'text-stone-400' : 'text-stone-900'
        }`}
      >
        {loading ? '—' : error ? 'N/D' : value}
      </p>
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </div>
  );
}
