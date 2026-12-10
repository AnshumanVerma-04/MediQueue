import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Lock, Mail, Shield, Stethoscope, User, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/BrandLogo';

const ROLE_CARDS = [
  {
    role: 'patient',
    title: 'Patient Portal',
    email: 'patient@mediqueue.org',
    desc: 'Book slots, view QR token & live queue',
    icon: User,
    accent: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    role: 'doctor',
    title: 'Doctor Console',
    email: 'doctor@mediqueue.org',
    desc: 'Manage queue, consultations, breaks & delays',
    icon: Stethoscope,
    accent: 'bg-ice-100 text-navy-700 border-ice-200',
  },
  {
    role: 'receptionist',
    title: 'Receptionist Desk',
    email: 'reception@mediqueue.org',
    desc: 'Walk-ins, QR check-in, tokens & triage',
    icon: UserCheck,
    accent: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    role: 'admin',
    title: 'Hospital Admin',
    email: 'admin@mediqueue.org',
    desc: 'Peak-hour analytics, departments & settings',
    icon: Shield,
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('patient');
  const [submitting, setSubmitting] = useState(false);

  const routeByRole = {
    patient: '/patient/overview',
    doctor: '/doctor/overview',
    receptionist: '/receptionist/overview',
    admin: '/admin/overview',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login({ email, password, role });
      toast.success(`Welcome back, ${loggedIn.name}`);
      navigate(routeByRole[loggedIn.role] || '/patient/overview');
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Unable to sign in. Verify your credentials and ensure the API server is running.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrefillRole = (card) => {
    setRole(card.role);
    setEmail(card.email);
    toast(`Selected ${card.title}. Enter your account password to sign in.`);
  };

  return (
    <div className="bg-clinical-grid py-14 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 mq-card p-8">
          <BrandLogo size="sm" />
          <h1 className="mt-6 text-2xl font-extrabold text-navy-900">Sign in to MediQueue</h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your outpatient portal or hospital operations workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mq-label">Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="mq-input">
                <option value="patient">Patient</option>
                <option value="doctor">Doctor</option>
                <option value="receptionist">Receptionist</option>
                <option value="admin">Hospital Admin</option>
              </select>
            </div>

            <div>
              <label className="mq-label">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@mediqueue.org"
                  className="mq-input pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mq-label">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mq-input pl-10"
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="mq-btn-primary w-full py-3">
              {submitting ? 'Signing In...' : 'Sign In'} <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New patient at MediQueue?{' '}
            <Link to="/register" className="font-semibold text-teal-600 hover:text-teal-700">
              Create an account
            </Link>
          </p>
        </div>

        {/* Seeded Role Selector */}
        <div className="lg:col-span-6 space-y-4">
          <div className="mq-card p-6 bg-navy-900 text-white border-navy-800">
            <span className="inline-block rounded-full bg-teal-500/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-teal-300">
              Role Quick-Fill
            </span>
            <h2 className="mt-3 text-xl font-bold">Hospital Role Accounts</h2>
            <p className="mt-1 text-sm text-slate-300">
              Select a role below to pre-fill the seeded email address (run <code className="font-mono text-teal-300">npm run seed</code> in the server folder; see README for setup).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {ROLE_CARDS.map((card) => (
              <button
                key={card.role}
                type="button"
                onClick={() => handlePrefillRole(card)}
                className="mq-card-hover flex items-center justify-between gap-4 p-4 text-left group"
              >
                <div className="flex items-center gap-3.5">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${card.accent}`}>
                    <card.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-navy-900">{card.title}</p>
                    <p className="text-xs text-slate-500">
                      {card.email} · {card.desc}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-teal-600" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
