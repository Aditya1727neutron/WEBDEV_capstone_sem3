import { Toaster } from 'react-hot-toast';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage';
import AdminAppointmentsPage from './pages/admin/AdminAppointmentsPage';
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage';
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage';
import AdminReceptionistsPage from './pages/admin/AdminReceptionistsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DoctorAppointmentsPage from './pages/doctor/DoctorAppointmentsPage';
import DoctorAvailabilityPage from './pages/doctor/DoctorAvailabilityPage';
import DoctorConsultationPage from './pages/doctor/DoctorConsultationPage';
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorPatientHistoryPage from './pages/doctor/DoctorPatientHistoryPage';
import BookAppointmentPage from './pages/patient/BookAppointmentPage';
import MyAppointmentsPage from './pages/patient/MyAppointmentsPage';
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientLiveQueuePage from './pages/patient/PatientLiveQueuePage';
import PatientPrescriptionsPage from './pages/patient/PatientPrescriptionsPage';
import PatientProfilePage from './pages/patient/PatientProfilePage';
import PatientReportsPage from './pages/patient/PatientReportsPage';
import DoctorDetailPage from './pages/public/DoctorDetailPage';
import DoctorsListPage from './pages/public/DoctorsListPage';
import LandingPage from './pages/public/LandingPage';
import NotFoundPage from './pages/public/NotFoundPage';
import ReceptionQueuePage from './pages/reception/ReceptionQueuePage';
import ReceptionWalkInPage from './pages/reception/ReceptionWalkInPage';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
          <Routes>
            {/* Public Layout */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/doctors" element={<DoctorsListPage />} />
              <Route path="/doctors/:id" element={<DoctorDetailPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Protected Actor Portals */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                {/* Patient */}
                <Route element={<RoleRoute allowedRoles={['patient']} />}>
                  <Route path="/patient/dashboard" element={<PatientDashboard />} />
                  <Route path="/patient/book" element={<BookAppointmentPage />} />
                  <Route path="/patient/appointments" element={<MyAppointmentsPage />} />
                  <Route path="/patient/queue" element={<PatientLiveQueuePage />} />
                  <Route path="/patient/prescriptions" element={<PatientPrescriptionsPage />} />
                  <Route path="/patient/reports" element={<PatientReportsPage />} />
                  <Route path="/patient/profile" element={<PatientProfilePage />} />
                </Route>

                {/* Doctor */}
                <Route element={<RoleRoute allowedRoles={['doctor']} />}>
                  <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
                  <Route path="/doctor/appointments" element={<DoctorAppointmentsPage />} />
                  <Route path="/doctor/consult/:appointmentId" element={<DoctorConsultationPage />} />
                  <Route path="/doctor/patients/:id/history" element={<DoctorPatientHistoryPage />} />
                  <Route path="/doctor/availability" element={<DoctorAvailabilityPage />} />
                </Route>

                {/* Receptionist */}
                <Route element={<RoleRoute allowedRoles={['receptionist']} />}>
                  <Route path="/reception/queue" element={<ReceptionQueuePage />} />
                  <Route path="/reception/walk-in" element={<ReceptionWalkInPage />} />
                </Route>

                {/* Admin */}
                <Route element={<RoleRoute allowedRoles={['admin']} />}>
                  <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                  <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
                  <Route path="/admin/receptionists" element={<AdminReceptionistsPage />} />
                  <Route path="/admin/departments" element={<AdminDepartmentsPage />} />
                  <Route path="/admin/appointments" element={<AdminAppointmentsPage />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                </Route>
              </Route>
            </Route>

            {/* 404 */}
            <Route element={<PublicLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
