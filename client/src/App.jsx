import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { HospitalProvider } from './context/HospitalContext';
import { LanguageProvider } from './context/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import PatientLayout from './layouts/PatientLayout';
import DoctorLayout from './layouts/DoctorLayout';
import ReceptionistLayout from './layouts/ReceptionistLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import FindDoctorsPage from './pages/public/FindDoctorsPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ContactPage from './pages/public/ContactPage';

// Patient Pages
import PatientOverview from './pages/patient/PatientOverview';
import BookAppointment from './pages/patient/BookAppointment';
import PatientAppointments from './pages/patient/PatientAppointments';
import LiveQueue from './pages/patient/LiveQueue';
import PatientNotifications from './pages/patient/PatientNotifications';
import PatientProfile from './pages/patient/PatientProfile';

// Doctor Pages
import DoctorOverview from './pages/doctor/DoctorOverview';
import DoctorQueue from './pages/doctor/DoctorQueue';
import CurrentConsultation from './pages/doctor/CurrentConsultation';
import DoctorSchedule from './pages/doctor/DoctorSchedule';
import DoctorHistory from './pages/doctor/DoctorHistory';

// Receptionist Pages
import ReceptionistOverview from './pages/receptionist/ReceptionistOverview';
import RegisterPatientDesk from './pages/receptionist/RegisterPatientDesk';
import ReceptionistBook from './pages/receptionist/ReceptionistBook';
import ManageQueuesDesk from './pages/receptionist/ManageQueuesDesk';
import SearchPatientsDesk from './pages/receptionist/SearchPatientsDesk';

// Admin Pages
import AdminOverview from './pages/admin/AdminOverview';
import AdminAnalytics from './pages/admin/AdminAnalytics';
import ManageDepartments from './pages/admin/ManageDepartments';
import ManageDoctors from './pages/admin/ManageDoctors';
import ManageStaff from './pages/admin/ManageStaff';
import SystemSettings from './pages/admin/SystemSettings';

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <HospitalProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3200,
              style: {
                borderRadius: '14px',
                background: '#0E2246',
                color: '#fff',
                fontSize: '13px',
                fontWeight: '600',
              },
            }}
          />

          <Routes>
            {/* Public Portal */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/doctors" element={<FindDoctorsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/contact" element={<ContactPage />} />
            </Route>

            {/* Patient Dashboard */}
            <Route
              path="/patient"
              element={
                <ProtectedRoute allowedRoles={['patient']}>
                  <PatientLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<PatientOverview />} />
              <Route path="book" element={<BookAppointment />} />
              <Route path="appointments" element={<PatientAppointments />} />
              <Route path="queue" element={<LiveQueue />} />
              <Route path="notifications" element={<PatientNotifications />} />
              <Route path="profile" element={<PatientProfile />} />
            </Route>

            {/* Doctor Dashboard */}
            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={['doctor']}>
                  <DoctorLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<DoctorOverview />} />
              <Route path="queue" element={<DoctorQueue />} />
              <Route path="consultation" element={<CurrentConsultation />} />
              <Route path="schedule" element={<DoctorSchedule />} />
              <Route path="history" element={<DoctorHistory />} />
            </Route>

            {/* Receptionist Dashboard */}
            <Route
              path="/receptionist"
              element={
                <ProtectedRoute allowedRoles={['receptionist']}>
                  <ReceptionistLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<ReceptionistOverview />} />
              <Route path="register" element={<RegisterPatientDesk />} />
              <Route path="book" element={<ReceptionistBook />} />
              <Route path="queues" element={<ManageQueuesDesk />} />
              <Route path="patients" element={<SearchPatientsDesk />} />
            </Route>

            {/* Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<AdminOverview />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="departments" element={<ManageDepartments />} />
              <Route path="doctors" element={<ManageDoctors />} />
              <Route path="staff" element={<ManageStaff />} />
              <Route path="settings" element={<SystemSettings />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </HospitalProvider>
      </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
