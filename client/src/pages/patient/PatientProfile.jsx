import { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHospital } from '../../context/HospitalContext';

export default function PatientProfile() {
  const { user, refreshCurrentUser } = useAuth();
  const { updatePatientProfile } = useHospital();

  const profile = user?.patientProfile;
  const emergencyText =
    typeof profile?.emergencyContact === 'object'
      ? [profile.emergencyContact.name, profile.emergencyContact.phone].filter(Boolean).join(' · ')
      : profile?.emergencyContact || '';

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: profile?.phone || user?.phone || '',
    email: user?.email || '',
    bloodGroup: profile?.bloodGroup || 'Unknown',
    address: profile?.address || '',
    emergencyContact: emergencyText,
    allergies: Array.isArray(profile?.allergies) ? profile.allergies.join(', ') : '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const p = user.patientProfile;
    setForm({
      name: user.name || '',
      phone: p?.phone || user.phone || '',
      email: user.email || '',
      bloodGroup: p?.bloodGroup || 'Unknown',
      address: p?.address || '',
      emergencyContact:
        typeof p?.emergencyContact === 'object'
          ? [p.emergencyContact.name, p.emergencyContact.phone].filter(Boolean).join(' · ')
          : p?.emergencyContact || '',
      allergies: Array.isArray(p?.allergies) ? p.allergies.join(', ') : '',
    });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const allergiesArr = form.allergies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await updatePatientProfile(profile?._id, {
      name: form.name,
      phone: form.phone,
      bloodGroup: form.bloodGroup,
      address: form.address,
      emergencyContact: { name: form.emergencyContact, phone: '', relation: '' },
      allergies: allergiesArr,
    });
    await refreshCurrentUser().catch(() => {});
    setSaving(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Patient Profile</h1>
        <p className="text-sm text-slate-500">Keep your contact details and clinical safety alerts up to date.</p>
      </div>

      <div className="mq-card p-6 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-navy-900 to-navy-800 text-white">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-500 font-bold text-lg text-white">
            {user?.avatarInitials || 'PT'}
          </div>
          <div>
            <h2 className="text-lg font-bold">{form.name}</h2>
            <p className="text-xs text-slate-300">
              Medical Record Number: <strong className="font-mono text-teal-300">{profile?.mrn || user?.mrn}</strong>
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-teal-200">
          <ShieldCheck className="h-4 w-4" /> Verified Outpatient ID
        </div>
      </div>

      <form onSubmit={handleSave} className="mq-card p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mq-label">Full Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Email Address</label>
            <input type="email" value={form.email} disabled className="mq-input bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="mq-label">Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Blood Group</label>
            <select
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              className="mq-input"
            >
              {['Unknown', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mq-label">Home Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Emergency Contact</label>
            <input
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              className="mq-input"
            />
          </div>
          <div>
            <label className="mq-label">Known Allergies (comma-separated)</label>
            <input
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              placeholder="e.g., Penicillin, Latex"
              className="mq-input"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" disabled={saving} className="mq-btn-primary">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
