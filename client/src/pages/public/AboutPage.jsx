import { Award, Building2, CheckCircle2, HeartHandshake, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
      <div className="max-w-3xl space-y-4">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-600">About MediQueue Medical Center</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
          Human-centered medicine backed by calm, predictable clinical operations.
        </h1>
        <p className="text-base leading-relaxed text-slate-600">
          Founded to eliminate crowded waiting rooms and fragmented scheduling, MediQueue combines board-certified outpatient specialists with real-time queue orchestration so every patient knows exactly when they will be seen.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Specialists On Staff', value: '47+', icon: Users },
          { label: 'Clinical Departments', value: '6 Wings', icon: Building2 },
          { label: 'Avg. Wait Reduction', value: '62%', icon: ShieldCheck },
          { label: 'Patient Satisfaction', value: '4.9 / 5', icon: Award },
        ].map((stat) => (
          <div key={stat.label} className="mq-card p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ice-100 text-navy-700">
              <stat.icon className="h-5 w-5" />
            </div>
            <p className="mt-4 text-3xl font-extrabold text-navy-900">{stat.value}</p>
            <p className="mt-1 text-sm text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="mq-card p-8 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
            <HeartHandshake className="h-4 w-4" /> Our Care Philosophy
          </div>
          <h2 className="text-2xl font-bold text-navy-900">Respecting your time is part of clinical care</h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Long, uncertain waits heighten patient anxiety and burden front-desk teams. Our unified platform synchronizes appointment slots, walk-in triage, doctor break windows, and live consultation durations into one transparent timeline.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-700">
            {[
              'Joint Commission Accredited Outpatient Facility',
              'Digital queue alerts for patients waiting off-site or in-lobby',
              'Dedicated walk-in triage lanes for urgent non-ER symptoms',
              'Seamless coordination between reception, nursing, and physicians',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mq-card bg-gradient-to-br from-navy-900 to-navy-800 p-8 text-white flex flex-col justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">Campus & Hours</p>
            <h2 className="mt-2 text-2xl font-bold">450 Longwood Medical Plaza</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Located in the heart of Boston’s medical corridor with direct transit access, underground patient parking, and accessible elevators to all four clinical wings.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/doctors" className="mq-btn-teal">
              Meet Our Doctors
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Contact Desk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
