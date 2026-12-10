import { Bell, CalendarCheck, CalendarPlus, LayoutDashboard, Radio, UserCircle } from 'lucide-react';
import DashboardShell from './DashboardShell';
import { useHospital } from '../context/HospitalContext';
import { useLanguage } from '../context/LanguageContext';

export default function PatientLayout() {
  const { notifications } = useHospital();
  const { t } = useLanguage();
  const unread = notifications.filter((n) => !n.read).length;

  const navItems = [
    { to: '/patient/overview', label: t('patientNav.overview'), icon: LayoutDashboard },
    { to: '/patient/book', label: t('patientNav.book'), icon: CalendarPlus },
    { to: '/patient/appointments', label: t('patientNav.appointments'), icon: CalendarCheck },
    { to: '/patient/queue', label: t('patientNav.queue'), icon: Radio },
    { to: '/patient/notifications', label: t('patientNav.notifications'), icon: Bell, badge: unread },
    { to: '/patient/profile', label: t('patientNav.profile'), icon: UserCircle },
  ];

  return (
    <DashboardShell
      roleLabel={t('roles.patient')}
      roleBadgeColor="bg-teal-50 text-teal-700 border-teal-200"
      navItems={navItems}
      notificationsLink="/patient/notifications"
    />
  );
}
