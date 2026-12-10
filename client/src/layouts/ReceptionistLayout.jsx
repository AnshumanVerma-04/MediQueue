import { CalendarPlus, LayoutDashboard, ListChecks, Search, UserPlus } from 'lucide-react';
import DashboardShell from './DashboardShell';
import { useLanguage } from '../context/LanguageContext';

export default function ReceptionistLayout() {
  const { t } = useLanguage();

  const navItems = [
    { to: '/receptionist/overview', label: t('receptionistNav.overview'), icon: LayoutDashboard },
    { to: '/receptionist/register', label: t('receptionistNav.register'), icon: UserPlus },
    { to: '/receptionist/book', label: t('receptionistNav.book'), icon: CalendarPlus },
    { to: '/receptionist/queues', label: t('receptionistNav.queues'), icon: ListChecks },
    { to: '/receptionist/patients', label: t('receptionistNav.patients'), icon: Search },
  ];

  return (
    <DashboardShell
      roleLabel={t('roles.receptionist')}
      roleBadgeColor="bg-purple-50 text-purple-700 border-purple-200"
      navItems={navItems}
    />
  );
}
