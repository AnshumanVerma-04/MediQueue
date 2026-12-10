import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Search, User } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/States';

export default function SearchPatientsDesk() {
  const { patients, appointments } = useHospital();
  const [query, setQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
    );
  }, [patients, query]);

  const patientVisits = selectedPatient
    ? appointments.filter((a) => a.patientId === selectedPatient.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Search Patients</h1>
          <p className="text-sm text-slate-500">Look up patient demographics, MRN, and recent appointment records.</p>
        </div>
        <Link to="/receptionist/register" className="mq-btn-teal">
          + Register New Patient
        </Link>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by patient name, MRN (e.g., MQ-2026-0419), or phone..."
          className="mq-input pl-10"
        />
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={User}
          title="No patient records found"
          description="Verify the MRN or register a new patient profile."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <div key={p.id} className="mq-card-hover p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-teal-700">{p.mrn}</span>
                    <h3 className="mt-1 text-base font-bold text-navy-900">{p.name}</h3>
                    <p className="text-xs text-slate-500">
                      {p.age} yrs · {p.gender} · Blood {p.bloodGroup}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <p className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" /> {p.phone}
                  </p>
                  <p className="text-slate-400">Allergies: {p.allergies}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedPatient(p)}
                  className="text-xs font-semibold text-navy-700 hover:text-teal-600"
                >
                  View Record →
                </button>
                <Link to="/receptionist/book" className="text-xs font-semibold text-teal-600 hover:text-teal-700">
                  Book Slot
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        title={selectedPatient?.name || 'Patient Record'}
        subtitle={selectedPatient ? `${selectedPatient.mrn} · ${selectedPatient.phone}` : ''}
      >
        {selectedPatient && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-400">Email</span>
                <p className="font-semibold text-navy-900 mt-0.5">{selectedPatient.email}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <span className="text-slate-400">Emergency Contact</span>
                <p className="font-semibold text-navy-900 mt-0.5">{selectedPatient.emergencyContact}</p>
              </div>
            </div>

            <div>
              <p className="mq-label">Visit History</p>
              {patientVisits.length === 0 ? (
                <p className="text-xs text-slate-500">No recorded visits yet.</p>
              ) : (
                <div className="space-y-2">
                  {patientVisits.map((v) => (
                    <div key={v.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs">
                      <div>
                        <p className="font-bold text-navy-900">{v.tokenNumber} · {v.doctorName}</p>
                        <p className="text-slate-500">{v.date} at {v.timeSlot}</p>
                      </div>
                      <Badge status={v.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
