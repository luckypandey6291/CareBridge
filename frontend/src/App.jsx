import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleGuard from './components/RoleGuard';
import Navbar from './components/Navbar';
import AboutPage from './pages/AboutPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PatientDashboard from './pages/PatientDashboard';
import ProviderDashboard from './pages/ProviderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AppointmentsPage from './pages/AppointmentsPage';
import InsurancePage from './pages/InsurancePage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import HealthHistoryPage from './pages/HealthHistoryPage';

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Navigate to="/about" replace />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/patient/dashboard"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PATIENT']}>
                      <PatientDashboard />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/patient/history"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PATIENT']}>
                      <HealthHistoryPage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/book-appointment"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PATIENT', 'PROVIDER', 'CLINIC_ADMIN']}>
                      <BookAppointmentPage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/provider/dashboard"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PROVIDER']}>
                      <ProviderDashboard />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['CLINIC_ADMIN']}>
                      <AdminDashboard />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/insurance"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PATIENT']}>
                      <InsurancePage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/clinicflow"
                element={
                  <ProtectedRoute>
                    <RoleGuard allowedRoles={['PATIENT', 'PROVIDER', 'CLINIC_ADMIN']}>
                      <AppointmentsPage />
                    </RoleGuard>
                  </ProtectedRoute>
                }
              />

              <Route path="/appointments" element={<Navigate to="/clinicflow" replace />} />

              <Route path="*" element={<Navigate to="/about" replace />} />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}
