import { useState } from 'react';
import { History, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/ui/States';

export default function DoctorHistory() {
  const { user } = useAuth();
  const { doctors, appointments, loading } = useHospital();
  const [search, setSearch] = useState('');

  const doctor =
    doctors.find((d) => d.userId === user?.id || d.id === user?.doctorProfile?._id) || doctors[0];

  if (loading && !doctor) return <LoadingSkeleton rows={3} />;
  if (!doctor) return <EmptyState icon={History} title="Doctor profile unavailable" />;

  const past = appointments.filter(
    (a) =>
      a.doctorId === doctor.id &&
      ['Completed', 'Cancelled', 'No-Show'].includes(a.status) &&
      (!search.trim() ||
        a.patientName.toLowerCase().includes(search.toLowerCase()) ||
        a.tokenNumber.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Appointment History</h1>
          <p className="text-sm text-slate-500">Review completed consultations and past patient encounters.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient or token..."
            className="mq-input pl-10"
          />
        </div>
      </div>

      {past.length === 0 ? (
        <EmptyState
          icon={History}
          title="No historical appointments found"
          description="Completed, cancelled, and no-show consultations will appear here."
        />
      ) : (
        <div className="mq-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Token</th>
                  <th className="px-5 py-3.5 font-semibold">Patient</th>
                  <th className="px-5 py-3.5 font-semibold">Date & Slot</th>
                  <th className="px-5 py-3.5 font-semibold">Reason</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {past.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-navy-800">{apt.tokenNumber}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{apt.patientName}</p>
                      <p className="text-xs text-slate-400">{apt.patientMrn}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {apt.date} · {apt.timeSlot}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600 max-w-xs truncate">{apt.reason}</td>
                    <td className="px-5 py-4">
                      <Badge status={apt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
