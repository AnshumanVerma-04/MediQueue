import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, CalendarCheck, Clock, Stethoscope, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useHospital } from '../../context/HospitalContext';
import { hospitalApi } from '../../services/hospitalService';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/States';

export default function AdminOverview() {
  const { departments } = useHospital();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await hospitalApi.getAdminAnalytics();
      setAnalytics(res.analytics);
    } catch (error) {
      setErr(error.response?.data?.message || 'Unable to load hospital analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (err) return <ErrorState description={err} onRetry={loadAnalytics} />;

  const summary = analytics?.summary || {};
  const weeklyThroughput = analytics?.weeklyThroughput || [];
  const peakHours = (analytics?.peakHours || []).map((p) => ({
    hour: p.slot,
    visits: p.visits,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Hospital Executive Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time clinical capacity, outpatient throughput, and operational performance from MongoDB.
          </p>
        </div>
        <Link to="/admin/analytics" className="mq-btn-primary">
          <Activity className="h-4 w-4" /> Detailed Reports
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Patients"
          value={(summary.totalPatients ?? 0).toLocaleString()}
          subtitle="Registered patient records"
          icon={Users}
          accent="teal"
        />
        <StatCard
          title="Total Doctors"
          value={summary.totalDoctors ?? 0}
          subtitle={`Across ${summary.totalDepartments ?? departments.length} departments`}
          icon={Stethoscope}
          accent="navy"
        />
        <StatCard
          title="Total Appointments"
          value={(summary.totalAppointments ?? 0).toLocaleString()}
          trend={`${summary.completionRate ?? 0}% completion`}
          subtitle={`${summary.activeQueueCount ?? 0} active in queue`}
          icon={CalendarCheck}
          accent="ice"
        />
        <StatCard
          title="Avg. Wait Time"
          value={`${summary.avgWaitMinutes ?? 0} mins`}
          subtitle="Across active queues"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="mq-card p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">Recent Daily Appointment Throughput</h2>
            <p className="text-xs text-slate-500">Scheduled vs Walk-in consultations</p>
          </div>
          {weeklyThroughput.length === 0 ? (
            <EmptyState title="No appointment data yet" description="Booked appointments will appear here." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyThroughput}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar dataKey="scheduled" name="Scheduled" fill="#142F5E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="walkIn" name="Walk-In / Emergency" fill="#0D9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mq-card p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-navy-900">Peak Slot Workload</h2>
            <p className="text-xs text-slate-500">Busiest outpatient appointment windows</p>
          </div>
          {peakHours.length === 0 ? (
            <EmptyState title="No slot metrics yet" description="Peak slot activity will populate from bookings." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={peakHours}>
                  <defs>
                    <linearGradient id="waitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Area type="monotone" dataKey="visits" name="Visits" stroke="#0D9488" strokeWidth={2.5} fill="url(#waitGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Department Load Table */}
      <div className="mq-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">Department Queue & Capacity Snapshot</h2>
          <Link to="/admin/departments" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
            Manage Departments →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-6 py-3 font-semibold">Department</th>
                <th className="px-6 py-3 font-semibold">Lead Physician</th>
                <th className="px-6 py-3 font-semibold">Active Queue</th>
                <th className="px-6 py-3 font-semibold">Avg. Wait</th>
                <th className="px-6 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departments.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-3.5 font-bold text-navy-900">{d.name}</td>
                  <td className="px-6 py-3.5 text-xs text-slate-600">{d.head}</td>
                  <td className="px-6 py-3.5 text-xs font-semibold text-navy-800">{d.activeQueue} patients</td>
                  <td className="px-6 py-3.5 text-xs text-teal-700 font-semibold">{d.avgWaitMins} mins</td>
                  <td className="px-6 py-3.5">
                    <Badge status={d.status} dot />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
