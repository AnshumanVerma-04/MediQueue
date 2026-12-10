import { BarChart3, Building2, LayoutDashboard, Settings, Stethoscope, Users } from 'lucide-react';
import DashboardShell from './DashboardShell';
import { useLanguage } from '../context/LanguageContext';

export default function AdminLayout() {
  const { t } = useLanguage();

  const navItems = [
    { to: '/admin/overview', label: t('adminNav.overview'), icon: LayoutDashboard },
    { to: '/admin/analytics', label: t('adminNav.analytics'), icon: BarChart3 },
    { to: '/admin/departments', label: t('adminNav.departments'), icon: Building2 },
    { to: '/admin/doctors', label: t('adminNav.doctors'), icon: Stethoscope },
    { to: '/admin/staff', label: t('adminNav.staff'), icon: Users },
    { to: '/admin/settings', label: t('adminNav.settings'), icon: Settings },
  ];

  return (
    <DashboardShell
      roleLabel={t('roles.admin')}
      roleBadgeColor="bg-amber-50 text-amber-700 border-amber-200"
      navItems={navItems}
    />
  );
}
