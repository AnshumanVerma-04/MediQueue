import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Activity, CheckCircle2, Clock, Download, UserX, XCircle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { hospitalApi } from '../../services/hospitalService';
import StatCard from '../../components/ui/StatCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/States';

export default function AdminAnalytics() {
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setErr(null);
    try {
      const res = await hospitalApi.getAdminAnalytics();
      setLiveData(res.analytics);
    } catch (error) {
      setErr(error.response?.data?.message || 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (err) return <ErrorState description={err} onRetry={loadAnalytics} />;

  const summary = liveData?.summary || {
    completionRate: 0,
    cancellationRate: 0,
    noShowRate: 0,
    avgWaitMinutes: 0,
  };

  const peakHoursData = (liveData?.peakHours || []).map((p) => ({
    hour: p.slot,
    visits: p.visits,
    walkIns: p.walkIns,
  }));

  const utilizationData = liveData?.doctorUtilization || [];
  const departmentLoad = liveData?.departmentLoad || [];
  const weeklyOutcomes = liveData?.weeklyThroughput || [];

  const handleExportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Completion Rate (%)', summary.completionRate],
      ['Cancellation Rate (%)', summary.cancellationRate],
      ['No-Show Rate (%)', summary.noShowRate],
      ['Average Wait Time (mins)', summary.avgWaitMinutes],
      [],
      ['Peak Slot', 'Total Visits', 'Walk-Ins'],
      ...peakHoursData.map((p) => [p.hour, p.visits, p.walkIns]),
      [],
      ['Doctor', 'Utilization (%)', 'Completed'],
      ...utilizationData.map((d) => [d.doctorName, d.utilizationPct, d.completed]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mediqueue-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics CSV downloaded.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Peak-Hour Analytics & Operational Reports</h1>
          <p className="text-sm text-slate-500">
            Live database metrics for peak clinic hours, department workload, completion/cancellation/no-show rates, and doctor utilization.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="mq-btn-secondary"
        >
          <Download className="h-4 w-4" /> Export Report
        </button>
      </div>

      {/* Key Operational Rate KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Completion Rate"
          value={`${summary.completionRate}%`}
          subtitle="Completed consultations"
          icon={CheckCircle2}
          accent="teal"
        />
        <StatCard
          title="Cancellation Rate"
          value={`${summary.cancellationRate}%`}
          subtitle="Waitlist auto-triggered"
          icon={XCircle}
          accent="amber"
        />
        <StatCard
          title="No-Show Rate"
          value={`${summary.noShowRate}%`}
          subtitle="Skipped queue tokens"
          icon={UserX}
          accent="navy"
        />
        <StatCard
          title="Avg. Waiting Time"
          value={`${summary.avgWaitMinutes} mins`}
          subtitle="Across active queues"
          icon={Clock}
          accent="ice"
        />
      </div>

      {/* Peak Hours & Doctor Utilization */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="mq-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-1">Peak-Hour Slot Volume</h2>
          <p className="text-xs text-slate-500 mb-4">Busiest outpatient appointment slots & walk-ins</p>
          {peakHoursData.length === 0 ? (
            <EmptyState title="No peak-hour data yet" description="Bookings will populate busiest hours." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakHoursData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend />
                  <Bar dataKey="visits" name="Total Visits" fill="#142F5E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="walkIns" name="Walk-Ins" fill="#0D9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mq-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Doctor Slot Utilization (%)</h2>
              <p className="text-xs text-slate-500">Booked capacity & completed visits per physician</p>
            </div>
            <Activity className="h-4 w-4 text-teal-600" />
          </div>
          {utilizationData.length === 0 ? (
            <EmptyState title="No utilization data yet" description="Doctor metrics appear once appointments are recorded." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={utilizationData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis type="category" dataKey="doctorName" width={130} tick={{ fontSize: 11, fill: '#334155' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Bar dataKey="utilizationPct" name="Utilization %" fill="#0D9488" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Department Workload & Appointment Outcomes */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="mq-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-1">Department Workload</h2>
          <p className="text-xs text-slate-500 mb-4">Total appointments vs completed visits per department</p>
          {departmentLoad.length === 0 ? (
            <EmptyState title="No department workload data" description="Department volume appears once appointments exist." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentLoad}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="_id" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend />
                  <Bar dataKey="appointments" name="Total" fill="#142F5E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="cancelled" name="Cancelled" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="mq-card p-6">
          <h2 className="text-base font-bold text-navy-900 mb-1">Daily Outcomes (Completed vs No-Show)</h2>
          <p className="text-xs text-slate-500 mb-4">Recent outpatient attendance breakdown</p>
          {weeklyOutcomes.length === 0 ? (
            <EmptyState title="No outcome history yet" description="Completed and no-show visits appear here." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyOutcomes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                  <Legend />
                  <Bar dataKey="completed" name="Completed" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="noShow" name="No-Show" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
