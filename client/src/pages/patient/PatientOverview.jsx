import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CalendarCheck, CalendarPlus, Clock, Radio } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import StatCard from '../../components/ui/StatCard';
import TokenCard from '../../components/ui/TokenCard';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function PatientOverview() {
  const { user } = useAuth();
  const { appointments, notifications, liveQueueState, loading } = useHospital();

  if (loading && appointments.length === 0) return <LoadingSkeleton rows={4} />;

  const myAppointments = appointments;
  const activeVisit = myAppointments.find((a) => a.status === 'Checked-In' || a.status === 'In Consultation');
  const upcoming = myAppointments.filter((a) => a.status === 'Confirmed' || a.status === 'Checked-In' || a.status === 'In Consultation');
  const completedCount = myAppointments.filter((a) => a.status === 'Completed').length;
  const unreadNotifs = notifications.filter((n) => !n.read);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Welcome back, {user?.name}</h1>
          <p className="text-sm text-slate-500">
            Track your active hospital queue, upcoming visits, and digital tokens.
          </p>
        </div>
        <Link to="/patient/book" className="mq-btn-teal">
          <CalendarPlus className="h-4 w-4" />
          Book Appointment
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Queue Position"
          value={activeVisit ? (activeVisit.queuePosition === 0 ? 'In Room' : `#${activeVisit.queuePosition}`) : 'None'}
          subtitle={activeVisit ? `Token ${activeVisit.tokenNumber}` : 'No active check-in'}
          icon={Radio}
          accent="teal"
        />
        <StatCard
          title="Estimated Wait Time"
          value={activeVisit ? (activeVisit.status === 'In Consultation' ? '0 mins' : `~${activeVisit.estimatedWaitMins} mins`) : '—'}
          subtitle={activeVisit ? activeVisit.room : 'Check in to start tracking'}
          icon={Clock}
          accent="ice"
        />
        <StatCard
          title="Upcoming Visits"
          value={upcoming.length}
          subtitle={`${completedCount} completed visits`}
          icon={CalendarCheck}
          accent="navy"
        />
        <StatCard
          title="Unread Alerts"
          value={unreadNotifs.length}
          subtitle="Queue & reminder updates"
          icon={Bell}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Token & Live Queue */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900">Active Digital Token</h2>
            <Link to="/patient/queue" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
              Open Live Tracker →
            </Link>
          </div>
          {activeVisit ? (
            <TokenCard appointment={activeVisit} />
          ) : (
            <EmptyState
              icon={Radio}
              title="No active queue token right now"
              description="Once you book and check in for a visit, your digital token card and live wait estimate will appear here."
              action={
                <Link to="/patient/book" className="mq-btn-primary">
                  Book Next Visit
                </Link>
              }
            />
          )}
        </div>

        {/* Upcoming Appointments List + Alerts */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900">Upcoming Schedule</h2>
            <Link to="/patient/appointments" className="text-xs font-semibold text-navy-700 hover:text-teal-600">
              View All →
            </Link>
          </div>

          <div className="mq-card divide-y divide-slate-100">
            {upcoming.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">No upcoming appointments scheduled.</div>
            ) : (
              upcoming.slice(0, 3).map((apt) => (
                <div key={apt.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-navy-900">{apt.doctorName}</p>
                    <p className="text-xs text-slate-500">
                      {apt.department} · {apt.date} at {apt.timeSlot}
                    </p>
                  </div>
                  <Badge status={apt.status} />
                </div>
              ))
            )}
          </div>

          <div className="mq-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-navy-900">Recent Notifications</h3>
              <Link to="/patient/notifications" className="text-xs font-semibold text-teal-600">
                All Alerts <ArrowRight className="inline h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-2.5">
              {notifications.slice(0, 2).map((n) => (
                <div key={n.id} className="rounded-xl bg-slate-50 p-3 border border-slate-100">
                  <p className="text-xs font-bold text-navy-900">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
