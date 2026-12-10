import { useMemo, useState } from 'react';
import { CheckCircle2, ListChecks, QrCode, ShieldAlert, UserX, XCircle } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { useLanguage } from '../../context/LanguageContext';
import Badge from '../../components/ui/Badge';
import QrScannerModal from '../../components/ui/QrScannerModal';
import { EmptyState } from '../../components/ui/States';

export default function ManageQueuesDesk() {
  const {
    appointments,
    doctors,
    checkInPatient,
    cancelAppointment,
    markNoShow,
    updateQueuePriority,
  } = useHospital();
  const { t } = useLanguage();
  const [doctorFilter, setDoctorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const filtered = useMemo(() => {
    return appointments.filter((a) => {
      const docOk = !doctorFilter || a.doctorId === doctorFilter;
      const statusOk = !statusFilter || a.status === statusFilter;
      return docOk && statusOk;
    });
  }, [appointments, doctorFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Check-In, Queues & Triage</h1>
          <p className="text-sm text-slate-500">
            Check in arriving patients via QR scan, assign authorized emergency triage priority, or manage cancellations.
          </p>
        </div>
        <button type="button" onClick={() => setQrModalOpen(true)} className="mq-btn-teal">
          <QrCode className="h-4 w-4" />
          {t('queue.qrCheckIn')}
        </button>
      </div>

      {/* Filters */}
      <div className="mq-card p-4 grid gap-3 sm:grid-cols-2">
        <select value={doctorFilter} onChange={(e) => setDoctorFilter(e.target.value)} className="mq-input">
          <option value="">All Doctors & Clinics</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.department})
            </option>
          ))}
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="mq-input">
          <option value="">All Statuses</option>
          {['Confirmed', 'Checked-In', 'In Consultation', 'Completed', 'Cancelled', 'No-Show'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No queue items match your filters"
          description="Try resetting the doctor or status filter."
        />
      ) : (
        <div className="mq-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Token</th>
                  <th className="px-5 py-3.5 font-semibold">Patient</th>
                  <th className="px-5 py-3.5 font-semibold">Doctor / Room</th>
                  <th className="px-5 py-3.5 font-semibold">Slot & Priority</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Desk Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4 font-mono text-xs font-bold text-navy-800">{apt.tokenNumber}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-navy-900">{apt.patientName}</p>
                      <p className="text-xs text-slate-400">
                        {apt.patientMrn} · {apt.type}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      <p className="font-semibold text-slate-700">{apt.doctorName}</p>
                      <p className="text-slate-400">{apt.department} · {apt.room}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      <p>{apt.timeSlot}</p>
                      {apt.priority && apt.priority !== 'Normal' && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                          <ShieldAlert className="h-3 w-3" /> {apt.priority}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <Badge status={apt.status} dot />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {apt.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => checkInPatient(apt.id, apt.priority || 'Normal')}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Check In
                          </button>
                        )}
                        {['Confirmed', 'Checked-In'].includes(apt.status) && (
                          <>
                            {apt.priority !== 'Emergency' && (
                              <button
                                type="button"
                                onClick={() => updateQueuePriority(apt.id, 'Emergency', false)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                title="Authorize Emergency Priority"
                              >
                                <ShieldAlert className="h-3.5 w-3.5" /> Emergency
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => markNoShow(apt.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              <UserX className="h-3.5 w-3.5" /> No-Show
                            </button>
                            <button
                              type="button"
                              onClick={() => cancelAppointment(apt.id, 'Cancelled at front desk')}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <QrScannerModal isOpen={qrModalOpen} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
