import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  HeartPulse,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { useLanguage } from '../../context/LanguageContext';
import Badge from '../../components/ui/Badge';

export default function LandingPage() {
  const { departments, doctors } = useHospital();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const navigate = useNavigate();

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedDept) params.set('dept', selectedDept);
    navigate(`/doctors?${params.toString()}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-clinical-grid border-b border-slate-200/70">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-ice-50/90 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/90 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                {t('hero.badge')}
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1]">
                {t('hero.titleStart')}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-navy-700 to-teal-600">
                  {t('hero.titleHighlight')}
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {t('hero.subtitle')}
              </p>

              {/* Hero Doctor Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="rounded-2xl border border-slate-200 bg-white p-2.5 shadow-card sm:flex sm:items-center sm:gap-2"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3 py-2">
                  <Search className="h-4 w-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t('hero.searchPlaceholder')}
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="h-7 w-px bg-slate-200 hidden sm:block" />
                <div className="px-3 py-2 sm:w-48">
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full bg-transparent text-sm font-medium text-slate-700 focus:outline-none"
                  >
                    <option value="">{t('hero.allDepartments')}</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="mq-btn-primary w-full sm:w-auto px-5 py-3">
                  {t('hero.findDoctors')}
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-6 pt-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  47 Board-Certified Specialists
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-teal-600" />
                  12 min Avg. Outpatient Wait
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <QrCode className="h-4 w-4 text-teal-600" />
                  Instant Digital Token
                </span>
              </div>
            </div>

            {/* Right Column: Live Hospital Queue Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-elevated">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
                      Live Outpatient Pulse
                    </p>
                    <h3 className="text-lg font-bold text-navy-900">Department Queue Status</h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {departments.slice(0, 4).map((dept) => (
                    <div
                      key={dept.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 transition-colors hover:bg-ice-50/70"
                    >
                      <div>
                        <p className="text-sm font-bold text-navy-900">{dept.name}</p>
                        <p className="text-xs text-slate-500">{dept.floor}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-teal-700">~{dept.avgWaitMins} min wait</p>
                        <p className="text-[11px] text-slate-500">{dept.activeQueue} patients in queue</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex items-center justify-between rounded-2xl bg-navy-900 p-4 text-white">
                  <div>
                    <p className="text-xs text-slate-300">Already have a visit today?</p>
                    <p className="text-sm font-bold">Track your digital token live</p>
                  </div>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-400 transition-colors"
                  >
                    Open Portal <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Built For Every Care Role</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
            Designed to eliminate hospital bottlenecks
          </h2>
          <p className="mt-3 text-slate-600">
            From online appointment scheduling to live physician consultation controls and front-desk walk-in triage.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: CalendarCheck,
              title: 'Smart Slot Booking',
              desc: 'Real-time physician availability with automatic buffer protection and instant rescheduling.',
            },
            {
              icon: QrCode,
              title: 'Digital Token Cards',
              desc: 'Paperless tokens with live queue position, room number, and dynamic wait-time calculation.',
            },
            {
              icon: Stethoscope,
              title: 'Doctor Flow Controls',
              desc: 'One-click consultation start/complete, break scheduling, and transparent delay alerts.',
            },
            {
              icon: Users,
              title: 'Unified Front Desk',
              desc: 'Fast walk-in registration, QR check-in, no-show handling, and multi-clinic queue oversight.',
            },
          ].map((feat) => (
            <div key={feat.title} className="mq-card-hover p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ice-100 text-navy-700">
                <feat.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-navy-900">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Departments Grid */}
      <section className="border-y border-slate-200/80 bg-ice-50/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Clinical Specialties</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
                Centers of Outpatient Excellence
              </h2>
            </div>
            <Link to="/services" className="mq-btn-secondary">
              View All Departments <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept) => (
              <div key={dept.id} className="mq-card-hover flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-navy-50 px-2.5 py-1 font-mono text-xs font-bold text-navy-700">
                      {dept.code}
                    </span>
                    <Badge status={dept.status} dot />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy-900">{dept.name}</h3>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">{dept.description}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                  <span>{dept.doctorsCount} Specialists · {dept.floor}</span>
                  <Link
                    to={`/doctors?dept=${encodeURIComponent(dept.name)}`}
                    className="font-semibold text-teal-600 hover:text-teal-700"
                  >
                    Browse Doctors →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Specialists */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Medical Staff</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
              Meet Our Senior Specialists
            </h2>
          </div>
          <Link to="/doctors" className="mq-btn-secondary">
            Explore Full Directory <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {doctors.slice(0, 3).map((doc) => (
            <div key={doc.id} className="mq-card-hover p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-700 to-teal-600 font-bold text-white">
                    {doc.avatarInitials}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-navy-900">{doc.name}</h3>
                    <p className="text-xs font-medium text-teal-700">{doc.specialty}</p>
                  </div>
                </div>
                <Badge status={doc.availabilityStatus} dot />
              </div>
              <p className="mt-4 text-sm text-slate-600 line-clamp-2">{doc.bio}</p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {doc.room} · {doc.experience} yrs exp
                </span>
                <Link to="/login" className="font-semibold text-navy-700 hover:text-teal-600">
                  Book Slot →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-200/80 bg-slate-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">How MediQueue Works</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
              Three calm steps from booking to consultation
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Choose Doctor & Time Slot',
                desc: 'Filter by department, view real-time availability, and reserve your preferred appointment window.',
              },
              {
                step: '02',
                title: 'Receive Your Digital Token',
                desc: 'Check in at the lobby or remotely to activate your live queue token with accurate wait-time updates.',
              },
              {
                step: '03',
                title: 'Walk In Right On Time',
                desc: 'Get notified when you are #2 in line and proceed directly to the consultation room.',
              },
            ].map((item) => (
              <div key={item.step} className="mq-card p-7 relative">
                <span className="font-mono text-3xl font-extrabold text-ice-300">{item.step}</span>
                <h3 className="mt-3 text-lg font-bold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-900 via-navy-800 to-teal-800 px-8 py-12 text-white shadow-elevated sm:px-12">
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-300">
                <HeartPulse className="h-4 w-4" />
                Ready For Smarter Care
              </div>
              <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                Experience all 4 MediQueue portals right now
              </h2>
              <p className="mt-2 text-sm text-slate-200">
                Explore Patient booking & live token tracking, Doctor queue controls, Receptionist walk-in desk, and Admin analytics.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="mq-btn-teal px-6 py-3">
                Launch Demo Portal <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Create Patient Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
