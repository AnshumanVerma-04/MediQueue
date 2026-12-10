import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mq-card p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2.5 flex-1">
              <div className="h-4 w-1/3 rounded-lg bg-slate-200/80" />
              <div className="h-3 w-2/3 rounded-lg bg-slate-100" />
            </div>
            <div className="h-9 w-24 rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className="mq-card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ice-50 text-navy-600 border border-ice-100">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-bold text-navy-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  description = 'A temporary synchronization issue occurred. Please retry.',
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-8 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-rose-900">{title}</h3>
      <p className="mt-1 text-sm text-rose-700/80">{description}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 mq-btn-secondary border-rose-200 text-rose-700 hover:bg-rose-100/60">
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      )}
    </div>
  );
}
