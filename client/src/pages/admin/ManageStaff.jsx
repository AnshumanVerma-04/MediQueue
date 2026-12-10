import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

export default function ManageStaff() {
  const { staff, addStaffMember } = useHospital();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    role: 'receptionist',
    phone: '',
    email: '',
    password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await addStaffMember(form);
    setSubmitting(false);
    if (ok) {
      setOpen(false);
      setForm({ name: '', role: 'receptionist', phone: '', email: '', password: '' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Staff Management</h1>
          <p className="text-sm text-slate-500">Manage front-desk receptionists and hospital administrators.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="mq-btn-teal">
          <Plus className="h-4 w-4" /> Add Staff Member
        </button>
      </div>

      <div className="mq-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Staff Member</th>
                <th className="px-5 py-3.5 font-semibold">Role</th>
                <th className="px-5 py-3.5 font-semibold">Assigned Desk</th>
                <th className="px-5 py-3.5 font-semibold">Shift</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <p className="font-bold text-navy-900">{member.name}</p>
                    <p className="text-xs text-slate-400">{member.email}</p>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-navy-700">{member.role}</td>
                  <td className="px-5 py-4 text-xs text-slate-600">{member.desk}</td>
                  <td className="px-5 py-4 text-xs text-slate-600">{member.shift}</td>
                  <td className="px-5 py-4">
                    <Badge status={member.status} dot />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add Staff Member">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mq-label">Full Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Maya Brooks"
              className="mq-input"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mq-label">System Role</label>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="mq-input">
                <option value="receptionist">Receptionist</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div>
              <label className="mq-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 200-3000"
                className="mq-input"
              />
            </div>
          </div>
          <div>
            <label className="mq-label">Work Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@mediqueue.org"
              className="mq-input"
              required
            />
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
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="mq-btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="mq-btn-primary">
              {submitting ? 'Adding...' : 'Add to Roster'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
