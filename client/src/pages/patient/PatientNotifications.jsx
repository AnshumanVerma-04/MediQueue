import { Bell, CheckCheck, Clock, Sparkles } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { EmptyState } from '../../components/ui/States';

export default function PatientNotifications() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useHospital();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Notifications</h1>
          <p className="text-sm text-slate-500">
            Queue position alerts, appointment confirmations, and schedule updates.
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={markAllNotificationsRead} className="mq-btn-secondary text-xs">
            <CheckCheck className="h-4 w-4 text-teal-600" />
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Real-time alerts about your digital tokens and doctor schedules will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markNotificationRead(notif.id)}
              className={`mq-card cursor-pointer p-5 transition-all ${
                !notif.read ? 'border-l-4 border-l-teal-600 bg-ice-50/40' : 'opacity-85'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      !notif.read ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-navy-900">{notif.title}</h3>
                      {!notif.read && (
                        <span className="h-2 w-2 rounded-full bg-teal-600" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400">
                  <Clock className="h-3 w-3" /> {notif.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
