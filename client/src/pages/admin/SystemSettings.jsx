import { useEffect, useState } from 'react';
import { Save, Sliders } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';

export default function SystemSettings() {
  const { systemSettings, updateSystemSettings } = useHospital();
  const [form, setForm] = useState(systemSettings);

  useEffect(() => {
    setForm(systemSettings);
  }, [systemSettings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await updateSystemSettings(form);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">System Settings</h1>
        <p className="text-sm text-slate-500">
          Configure global hospital queue rules, appointment intervals, and patient notifications.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mq-card p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <Sliders className="h-5 w-5 text-teal-600" />
          <h2 className="text-base font-bold text-navy-900">Queue & Scheduling Rules</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mq-label">Hospital Display Name</label>
            <input
              value={form.hospitalName}
              onChange={(e) => setForm({ ...form, hospitalName: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Default Consultation Window (Mins)</label>
            <input
              type="number"
              min="5"
              max="60"
              value={form.defaultConsultMins}
              onChange={(e) => setForm({ ...form, defaultConsultMins: Number(e.target.value) })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Max Walk-Ins Per Hour</label>
            <input
              type="number"
              min="1"
              max="40"
              value={form.maxWalkInsPerHour}
              onChange={(e) => setForm({ ...form, maxWalkInsPerHour: Number(e.target.value) })}
              className="mq-input"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          {[
            {
              key: 'smsRemindersEnabled',
              title: 'Automated SMS & Digital Token Alerts',
              desc: 'Notify patients automatically when they reach position #2 in queue.',
            },
            {
              key: 'allowSameDayReschedule',
              title: 'Allow Same-Day Patient Rescheduling',
              desc: 'Permit patients to move slots up to 2 hours before appointment time.',
            },
            {
              key: 'maintenanceMode',
              title: 'Pause New Online Bookings (Maintenance)',
              desc: 'Temporarily restrict bookings to Receptionist Desk walk-ins only.',
            },
          ].map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 cursor-pointer"
            >
              <div>
                <p className="text-sm font-bold text-navy-900">{toggle.title}</p>
                <p className="text-xs text-slate-500">{toggle.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(form[toggle.key])}
                onChange={(e) => setForm({ ...form, [toggle.key]: e.target.checked })}
                className="h-5 w-5 accent-teal-600 rounded"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end pt-2">
          <button type="submit" className="mq-btn-primary">
            <Save className="h-4 w-4" /> Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
