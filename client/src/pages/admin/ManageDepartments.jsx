import { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

export default function ManageDepartments() {
  const { departments, addDepartment } = useHospital();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', floor: 'Floor 3 · Wing B', head: '', description: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    addDepartment(form);
    setOpen(false);
    setForm({ name: '', code: '', floor: 'Floor 3 · Wing B', head: '', description: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Department Management</h1>
          <p className="text-sm text-slate-500">Configure hospital outpatient wings, codes, and clinical leads.</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="mq-btn-teal">
          <Plus className="h-4 w-4" /> Add Department
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => (
          <div key={dept.id} className="mq-card p-6 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice-100 text-navy-700">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-teal-700">{dept.code}</span>
                  <h3 className="text-base font-bold text-navy-900">{dept.name}</h3>
                </div>
              </div>
              <Badge status={dept.status} dot />
            </div>
            <p className="text-xs text-slate-600">{dept.description}</p>
            <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 space-y-1">
              <p>Lead: <strong className="text-navy-900">{dept.head}</strong></p>
              <p>{dept.floor} · {dept.doctorsCount} Doctors</p>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add Clinical Department">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mq-label">Department Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Ophthalmology"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Code</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="OPH"
                maxLength={4}
                className="mq-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="mq-label">Department Head</label>
            <input
              value={form.head}
              onChange={(e) => setForm({ ...form, head: e.target.value })}
              placeholder="Dr. Clara Wu"
              className="mq-input"
              required
            />
          </div>
          <div>
            <label className="mq-label">Floor / Wing</label>
            <input
              value={form.floor}
              onChange={(e) => setForm({ ...form, floor: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mq-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="mq-btn-secondary">Cancel</button>
            <button type="submit" className="mq-btn-primary">Save Department</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
