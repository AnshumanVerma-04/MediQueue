const VARIANT_CLASSES = {
  Confirmed: 'bg-ice-100 text-navy-700 border-ice-200',
  Waiting: 'bg-ice-100 text-navy-700 border-ice-200',
  'Checked-In': 'bg-teal-50 text-teal-700 border-teal-200',
  'Checked-in': 'bg-teal-50 text-teal-700 border-teal-200',
  'In Consultation': 'bg-navy-700 text-white border-navy-700',
  'In consultation': 'bg-navy-700 text-white border-navy-700',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  'No-Show': 'bg-rose-50 text-rose-700 border-rose-200',
  'No-show': 'bg-rose-50 text-rose-700 border-rose-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'On Break': 'bg-amber-50 text-amber-700 border-amber-200',
  Offline: 'bg-slate-100 text-slate-500 border-slate-200',
  Operational: 'bg-teal-50 text-teal-700 border-teal-200',
  'High Volume': 'bg-amber-50 text-amber-700 border-amber-200',
  'On Duty': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Walk-In': 'bg-purple-50 text-purple-700 border-purple-200',
  Emergency: 'bg-rose-50 text-rose-700 border-rose-200',
  Scheduled: 'bg-slate-100 text-slate-700 border-slate-200',
  info: 'bg-ice-100 text-navy-700 border-ice-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function Badge({ status, children, className = '', dot = false }) {
  const label = children || status;
  const style = VARIANT_CLASSES[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            status === 'In Consultation'
              ? 'bg-teal-300 animate-pulse'
              : status === 'Checked-In' || status === 'Available' || status === 'Operational'
              ? 'bg-teal-500'
              : status === 'On Break' || status === 'High Volume'
              ? 'bg-amber-500'
              : 'bg-current'
          }`}
        />
      )}
      {label}
    </span>
  );
}
