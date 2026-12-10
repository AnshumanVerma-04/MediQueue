export default function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'navy' }) {
  const accentMap = {
    navy: 'bg-navy-50 text-navy-700 border-navy-100',
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    ice: 'bg-ice-100 text-navy-700 border-ice-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  };

  return (
    <div className="mq-card-hover p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="text-2xl font-bold tracking-tight text-navy-900">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${accentMap[accent] || accentMap.navy}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          {trend && (
            <span className="inline-flex items-center font-semibold text-teal-600">{trend}</span>
          )}
          {subtitle && <span className="text-slate-500">{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
