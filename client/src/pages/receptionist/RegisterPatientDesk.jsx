import { useState } from 'react';
import { Ticket, UserPlus } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import TokenCard from '../../components/ui/TokenCard';

export default function RegisterPatientDesk() {
  const { doctors, registerNewPatient, bookAppointment } = useHospital();

  const [mode, setMode] = useState('walkin');
  const [submitting, setSubmitting] = useState(false);
  const [generatedToken, setGeneratedToken] = useState(null);
  const [form, setForm] = useState({
    name: '',
    age: '',
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '',
    email: '',
    address: '',
    emergencyContact: '',
    doctorId: doctors[0]?.id || '',
    priority: 'Normal',
    reason: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    const patient = await registerNewPatient({
      name: form.name,
      age: Number(form.age) || 35,
      gender: form.gender,
      bloodGroup: form.bloodGroup,
      phone: form.phone,
      email: form.email || `walkin.${Date.now()}@mediqueue.local`,
      address: form.address || 'Walk-in Desk Registration',
      emergencyContact: form.emergencyContact || 'On file',
    });

    if (patient && mode === 'walkin') {
      const nowSlot = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const todayStr = new Date().toISOString().slice(0, 10);
      const apt = await bookAppointment({
        patientId: patient.id,
        patientName: patient.name,
        patientMrn: patient.mrn,
        doctorId: form.doctorId,
        date: todayStr,
        timeSlot: nowSlot,
        reason: form.reason || 'Walk-in outpatient consultation',
        type: form.priority === 'Emergency' ? 'Emergency' : 'Walk-In',
        priority: form.priority,
      });
      if (apt) setGeneratedToken(apt);
    }

    setSubmitting(false);
    setForm((prev) => ({
      ...prev,
      name: '',
      age: '',
      phone: '',
      email: '',
      address: '',
      emergencyContact: '',
      priority: 'Normal',
      reason: '',
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Patient & Walk-In Registration</h1>
          <p className="text-sm text-slate-500">
            Register a new outpatient record or issue an express walk-in / emergency triage token immediately.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setMode('walkin')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              mode === 'walkin' ? 'bg-navy-700 text-white' : 'text-slate-600'
            }`}
          >
            Walk-In + Token
          </button>
          <button
            type="button"
            onClick={() => setMode('standard')}
            className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              mode === 'standard' ? 'bg-navy-700 text-white' : 'text-slate-600'
            }`}
          >
            Standard Registration
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-7 mq-card p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserPlus className="h-5 w-5 text-teal-600" />
            <h2 className="text-base font-bold text-navy-900">
              {mode === 'walkin' ? 'Express Walk-In Intake' : 'New Patient Profile'}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mq-label">Patient Full Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Jordan Vance"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Phone Number</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 390-1200"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="patient@example.com"
                className="mq-input"
              />
            </div>
            <div>
              <label className="mq-label">Age</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="34"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Gender / Blood Group</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="mq-input"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
                <select
                  value={form.bloodGroup}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  className="mq-input"
                >
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                    <option key={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>

            {mode === 'walkin' && (
              <>
                <div>
                  <label className="mq-label">Assign Triage Doctor</label>
                  <select
                    value={form.doctorId}
                    onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                    className="mq-input"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} — {d.department} ({d.room})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mq-label">Clinical Triage Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="mq-input"
                  >
                    <option value="Normal">Normal Walk-In</option>
                    <option value="Urgent">Urgent Priority</option>
                    <option value="Emergency">Emergency Triage</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mq-label">Chief Complaint / Visit Reason</label>
                  <input
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="e.g., Acute fever & throat pain"
                    className="mq-input"
                    required
                  />
                </div>
              </>
            )}
          </div>

          <button type="submit" disabled={submitting} className="mq-btn-teal w-full py-3">
            {submitting
              ? 'Processing...'
              : mode === 'walkin'
              ? 'Register Walk-In & Generate Token'
              : 'Save Patient Record'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-4">
          {generatedToken ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Ticket className="h-4 w-4 text-teal-600" />
                Issued Walk-In Token
              </div>
              <TokenCard appointment={generatedToken} />
            </div>
          ) : (
            <div className="mq-card p-6 text-center space-y-2">
              <Ticket className="mx-auto h-9 w-9 text-ice-400" />
              <h3 className="text-sm font-bold text-navy-900">Instant Walk-In Token Preview</h3>
              <p className="text-xs text-slate-500">
                Submitting a Walk-In intake automatically checks the patient in and generates a live digital token card here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
