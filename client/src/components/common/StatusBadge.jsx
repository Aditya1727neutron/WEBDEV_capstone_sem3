const STYLE_MAP = {
  BOOKED: 'bg-sky-50 text-sky-700 ring-sky-200',
  CHECKED_IN: 'bg-amber-50 text-amber-700 ring-amber-200',
  IN_PROGRESS: 'bg-violet-50 text-violet-700 ring-violet-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-700 ring-rose-200',
  NO_SHOW: 'bg-slate-100 text-slate-600 ring-slate-300',
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  FAILED: 'bg-rose-50 text-rose-700 ring-rose-200',
  REFUNDED: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  ONLINE: 'bg-teal-50 text-teal-700 ring-teal-200',
  WALK_IN: 'bg-orange-50 text-orange-700 ring-orange-200',
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  BLOCKED: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export default function StatusBadge({ value }) {
  const key = String(value || '').toUpperCase();
  const classes = STYLE_MAP[key] || 'bg-slate-100 text-slate-700 ring-slate-200';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${classes}`}
    >
      {key.replaceAll('_', ' ')}
    </span>
  );
}
