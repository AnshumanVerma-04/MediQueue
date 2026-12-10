import { Clock, History, LayoutDashboard, ListOrdered, Stethoscope } from 'lucide-react';
import DashboardShell from './DashboardShell';
import { useLanguage } from '../context/LanguageContext';

export default function DoctorLayout() {
  const { t } = useLanguage();

  const navItems = [
    { to: '/doctor/overview', label: t('doctorNav.overview'), icon: LayoutDashboard },
    { to: '/doctor/queue', label: t('doctorNav.queue'), icon: ListOrdered },
    { to: '/doctor/consultation', label: t('doctorNav.consultation'), icon: Stethoscope },
    { to: '/doctor/schedule', label: t('doctorNav.schedule'), icon: Clock },
    { to: '/doctor/history', label: t('doctorNav.history'), icon: History },
  ];

  return (
    <DashboardShell
      roleLabel={t('roles.doctor')}
      roleBadgeColor="bg-ice-100 text-navy-700 border-ice-200"
      navItems={navItems}
    />
  );
}
