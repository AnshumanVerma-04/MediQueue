import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const { registerPatient } = useAuth();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Prefer not to say',
    bloodGroup: 'O+',
    password: '',
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || form.password.length < 8) {
      toast.error('Please enter name, email, and a password of at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await registerPatient(form);
      toast.success('Patient account created! Welcome to MediQueue.');
      navigate('/patient/overview');
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Registration failed. Ensure the backend server and MongoDB are running.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-clinical-grid py-14 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-5 pt-2">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Patient Onboarding</p>
          <h1 className="text-3xl font-extrabold text-navy-900">Create your MediQueue Health ID</h1>
          <p className="text-sm leading-relaxed text-slate-600">
            One digital profile for online slot booking, real-time queue tracking, and visit history across every department.
          </p>
          <div className="space-y-3 pt-2">
            {[
              'Instant Medical Record Number (MRN) assignment',
              'Live digital token notifications & wait estimates',
              'One-click appointment rescheduling & cancellations',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 mq-card p-8 space-y-4">
          <h2 className="text-xl font-bold text-navy-900">Patient Registration</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mq-label">Full Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g., Maya Lin"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Email Address</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="maya@example.com"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Phone Number</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+1 (555) 234-5678"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Age</label>
              <input
                type="number"
                name="age"
                min="1"
                max="120"
                value={form.age}
                onChange={handleChange}
                placeholder="32"
                className="mq-input"
              />
            </div>
            <div>
              <label className="mq-label">Blood Group</label>
              <select name="bloodGroup" value={form.bloodGroup} onChange={handleChange} className="mq-input">
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mq-label">Password (min 8 characters)</label>
              <input
                type="password"
                name="password"
                minLength={8}
                value={form.password}
                onChange={handleChange}
                placeholder="Create a secure password"
                className="mq-input"
                required
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="mq-btn-teal w-full py-3 mt-2">
            {submitting ? 'Creating Account...' : 'Complete Registration'} <ArrowRight className="h-4 w-4" />
          </button>

          <p className="text-center text-sm text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-navy-700 hover:text-teal-600">
              Sign in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
