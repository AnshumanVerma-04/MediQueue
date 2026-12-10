import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

export default function ManageDoctors() {
  const { doctors, departments, addDoctor } = useHospital();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    departmentId: '',
    specialty: '',
    roomNumber: 'Room 310',
    experienceYears: 8,
    consultationFee: 130,
    bio: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await addDoctor({
      ...form,
      departmentId: form.departmentId || departments[0]?.id,
      experienceYears: Number(form.experienceYears),
      consultationFee: Number(form.consultationFee),
    });
    setSubmitting(false);
    if (ok) {
      setOpen(false);
      setForm({
        name: '',
        email: '',
        password: '',
        departmentId: departments[0]?.id || '',
        specialty: '',
        roomNumber: 'Room 310',
        experienceYears: 8,
        consultationFee: 130,
        bio: '',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Doctor Management</h1>
          <p className="text-sm text-slate-500">Onboard specialists, assign rooms, and monitor live status.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="mq-btn-teal">
          <Plus className="h-4 w-4" /> Onboard Doctor
        </button>
      </div>

      <div className="mq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Physician</th>
                <th className="px-5 py-3.5 font-semibold">Department</th>
                <th className="px-5 py-3.5 font-semibold">Room</th>
                <th className="px-5 py-3.5 font-semibold">Fee</th>
                <th className="px-5 py-3.5 font-semibold">Live Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {doctors.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-700 text-xs font-bold text-white">
                        {doc.avatarInitials}
                      </div>
                      <div>
                        <p className="font-bold text-navy-900">{doc.name}</p>
                        <p className="text-xs text-slate-500">{doc.specialty}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-teal-700">{doc.department}</td>
                  <td className="px-5 py-4 text-xs text-slate-600">{doc.room}</td>
                  <td className="px-5 py-4 text-xs font-bold text-navy-900">${doc.fee}</td>
                  <td className="px-5 py-4">
                    <Badge status={doc.availabilityStatus} dot />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Onboard New Physician">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mq-label">Doctor Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Liam Chen"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="liam.chen@mediqueue.org"
                className="mq-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="mq-label">Initial Password (min 8 chars)</label>
            <input
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Temporary secure password"
              className="mq-input"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mq-label">Department</label>
              <select
                value={form.departmentId || departments[0]?.id || ''}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="mq-input"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mq-label">Room</label>
              <input
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                className="mq-input"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mq-label">Specialty</label>
              <input
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                placeholder="Consultant Physician"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Fee ($)</label>
              <input
                type="number"
                value={form.consultationFee}
                onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                className="mq-input"
              />
            </div>
          </div>
          <div>
            <label className="mq-label">Short Bio</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="mq-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="mq-btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="mq-btn-primary">
              {submitting ? 'Creating...' : 'Add Physician'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
