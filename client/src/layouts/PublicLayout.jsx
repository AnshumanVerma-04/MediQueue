import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, PhoneCall, ShieldCheck, X } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import LanguageToggle from '../components/LanguageToggle';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.departments') },
    { to: '/doctors', label: t('nav.doctors') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const dashboardRoute = user
    ? {
        patient: '/patient/overview',
        doctor: '/doctor/overview',
        receptionist: '/receptionist/overview',
        admin: '/admin/overview',
      }[user.role] || '/patient/overview'
    : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="bg-navy-900 text-white text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-slate-200">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-400" />
            <span>24/7 Smart Outpatient Triage & Real-Time Token Tracking</span>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <PhoneCall className="h-3.5 w-3.5 text-teal-400" />
              Emergency Desk: <strong className="text-white">+1 (800) 555-0199</strong>
            </span>
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-ice-100 text-navy-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            <LanguageToggle />
            {user ? (
              <button
                type="button"
                onClick={() => navigate(dashboardRoute)}
                className="mq-btn-primary"
              >
                {t(`roles.${user.role}`, 'Portal')}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <Link to="/login" className="mq-btn-secondary">
                  {t('nav.signIn')}
                </Link>
                <Link to="/register" className="mq-btn-teal">
                  {t('nav.bookAppointment')}
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      isActive ? 'bg-ice-100 text-navy-800' : 'text-slate-600'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(dashboardRoute);
                  }}
                  className="mq-btn-primary w-full"
                >
                  Open Portal
                </button>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="mq-btn-secondary w-full">
                    {t('nav.signIn')}
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="mq-btn-teal w-full">
                    {t('nav.bookAppointment')}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-navy-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="space-y-4">
              <BrandLogo dark />
              <p className="text-sm leading-relaxed text-slate-400">
                Precision outpatient scheduling, live queue visibility, and calm waiting rooms for modern hospitals.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Hospital</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/about" className="hover:text-teal-300 transition-colors">{t('nav.about')}</Link></li>
                <li><Link to="/services" className="hover:text-teal-300 transition-colors">{t('nav.departments')}</Link></li>
                <li><Link to="/doctors" className="hover:text-teal-300 transition-colors">{t('nav.doctors')}</Link></li>
                <li><Link to="/contact" className="hover:text-teal-300 transition-colors">{t('nav.contact')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Portals</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/login" className="hover:text-teal-300 transition-colors">{t('roles.patient')}</Link></li>
                <li><Link to="/login" className="hover:text-teal-300 transition-colors">{t('roles.doctor')}</Link></li>
                <li><Link to="/login" className="hover:text-teal-300 transition-colors">{t('roles.receptionist')}</Link></li>
                <li><Link to="/login" className="hover:text-teal-300 transition-colors">{t('roles.admin')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">Medical Center</h4>
              <ul className="mt-4 space-y-2 text-sm text-slate-400">
                <li>450 Longwood Medical Plaza</li>
                <li>Boston, MA 02115</li>
                <li className="pt-1 text-teal-300 font-medium">care@mediqueue.org</li>
                <li>Mon–Sat: 7:30 AM – 8:00 PM</li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} MediQueue Health Systems. All rights reserved.</p>
            <p>HIPAA-Ready Architecture · Real-Time Queue Engine</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
