import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.js';
import { ThemeProvider } from './context/ThemeContext.js';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar.js';
import Footer from './components/Footer.js';
import ProtectedRoute from './components/ProtectedRoute.js';
import ChatbotWidget from './components/ChatbotWidget.js';

// Layout
import UserLayout from './components/user/UserLayout.js';
import DoctorLayout from './components/doctor/DoctorLayout.js';
import HospitalLayout from './components/hospital/HospitalLayout.js';
import AdminLayout from './components/admin/AdminLayout.js';

// Auth Pages
import PatientLogin from './pages/PatientLogin.js';
import StaffLogin from './pages/StaffLogin.js';
import PatientRegister from './pages/PatientRegister.js';
import ForgotPassword from './pages/ForgotPassword.js';
import NotFound from './pages/NotFound.js';

// Patient Feature Pages
import PatientDashboard from './pages/patient/PatientDashboard.js';
import PatientReports from './pages/patient/PatientReports.js';
import PatientDoctors from './pages/patient/PatientDoctors.js';
import PatientMeetings from './pages/patient/PatientMeetings.js';
import PatientChatbot from './pages/patient/PatientChatbot.js';
import PatientMedicines from './pages/patient/PatientMedicines.js';
import PatientOrders from './pages/patient/PatientOrders.js';
import PatientCamps from './pages/patient/PatientCamps.js';
import PatientNotifications from './pages/patient/PatientNotifications.js';
import PatientProfile from './pages/patient/PatientProfile.js';
import BloodBankPortal from './pages/patient/BloodBankPortal.js';

// Dedicated Doctor Feature Pages
import DoctorDashboard from './pages/doctor/DoctorDashboard.js';
import DoctorPatients from './pages/doctor/DoctorPatients.js';
import DoctorChats from './pages/doctor/DoctorChats.js';
import DoctorProfile from './pages/doctor/DoctorProfile.js';

// Dedicated Hospital & Admin Feature Pages
import HospitalDashboard from './pages/hospital/HospitalDashboard.js';
import HospitalInventory from './pages/hospital/HospitalInventory.js';
import HospitalRequests from './pages/hospital/HospitalRequests.js';
import HospitalDoctors from './pages/hospital/HospitalDoctors.js';
import HospitalOperations from './pages/hospital/HospitalOperations.js';
import HospitalProfile from './pages/hospital/HospitalProfile.js';

// Dedicated Unified Admin System Console
import AdminDashboard from './pages/admin/AdminDashboard.js';

const AppContent: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-850 dark:text-slate-100 transition-colors duration-200">
      {/* Navigation Bar */}
      <Navbar />

      {/* Main Content Viewport */}
      <main className="flex-1">
        <Routes>
          {/* Root Route: Patient Login Entry Point */}
          <Route path="/" element={<PatientLogin />} />
          <Route path="/login" element={<PatientLogin />} />
          <Route path="/patient/login" element={<PatientLogin />} />
          <Route path="/user/login" element={<PatientLogin />} />

          {/* Staff & Clinical Access Portal (Hospital | Admin | Donor) */}
          <Route path="/staff-login" element={<StaffLogin />} />

          {/* Registration & Password Reset */}
          <Route path="/register" element={<PatientRegister />} />
          <Route path="/patient/register" element={<PatientRegister />} />
          <Route path="/user/register" element={<PatientRegister />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Dedicated DOCTOR Portal (Clean clinical workspace, no patient-only features) */}
          <Route element={<ProtectedRoute allowedRoles={['DOCTOR', 'ADMIN']} />}>
            <Route path="/doctor" element={<DoctorLayout />}>
              <Route index element={<Navigate to="/doctor/dashboard" replace />} />
              <Route path="dashboard" element={<DoctorDashboard />} />
              <Route path="chats" element={<DoctorChats />} />
              <Route path="patients" element={<DoctorPatients />} />
              <Route path="profile" element={<DoctorProfile />} />
            </Route>
          </Route>

          {/* Dedicated ADMIN System Console (includes Super User oversight + Network Inventory & Requests) */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="hospitals" element={<AdminDashboard />} />
              <Route path="users" element={<AdminDashboard />} />
              <Route path="backend" element={<AdminDashboard />} />
              <Route path="inventory" element={<HospitalInventory />} />
              <Route path="requests" element={<HospitalRequests />} />
              <Route path="doctors" element={<HospitalDoctors />} />
              <Route path="operations" element={<HospitalOperations />} />
            </Route>
          </Route>

          {/* Dedicated HOSPITAL & ADMIN Command Portal */}
          <Route element={<ProtectedRoute allowedRoles={['HOSPITAL', 'ADMIN']} />}>
            <Route path="/hospital" element={<HospitalLayout />}>
              <Route index element={<Navigate to="/hospital/dashboard" replace />} />
              <Route path="dashboard" element={<HospitalDashboard />} />
              <Route path="inventory" element={<HospitalInventory />} />
              <Route path="requests" element={<HospitalRequests />} />
              <Route path="doctors" element={<HospitalDoctors />} />
              <Route path="operations" element={<HospitalOperations />} />
              <Route path="profile" element={<HospitalProfile />} />
            </Route>
          </Route>

          {/* Unified Patient/User Portal Features */}
          <Route element={<ProtectedRoute allowedRoles={['USER', 'PATIENT', 'DONOR', 'ADMIN']} />}>
            <Route path="/patient" element={<UserLayout />}>
              <Route index element={<Navigate to="/patient/dashboard" replace />} />
              <Route path="dashboard" element={<PatientDashboard />} />
              <Route path="reports" element={<PatientReports />} />
              <Route path="doctors" element={<PatientDoctors />} />
              <Route path="meetings" element={<PatientMeetings />} />
              <Route path="chatbot" element={<PatientChatbot />} />
              <Route path="medicines" element={<PatientMedicines />} />
              <Route path="orders" element={<PatientOrders />} />
              <Route path="camps" element={<PatientCamps />} />
              <Route path="blood-bank" element={<BloodBankPortal />} />
              <Route path="notifications" element={<PatientNotifications />} />
              <Route path="profile" element={<PatientProfile />} />
            </Route>

            {/* Backwards compatibility aliases for /user/* -> /patient/* */}
            <Route path="/user" element={<UserLayout />}>
              <Route index element={<Navigate to="/patient/dashboard" replace />} />
              <Route path="dashboard" element={<PatientDashboard />} />
              <Route path="reports" element={<PatientReports />} />
              <Route path="doctors" element={<PatientDoctors />} />
              <Route path="meetings" element={<PatientMeetings />} />
              <Route path="chatbot" element={<PatientChatbot />} />
              <Route path="medicines" element={<PatientMedicines />} />
              <Route path="orders" element={<PatientOrders />} />
              <Route path="camps" element={<PatientCamps />} />
              <Route path="blood-bank" element={<BloodBankPortal />} />
              <Route path="notifications" element={<PatientNotifications />} />
              <Route path="profile" element={<PatientProfile />} />
            </Route>
          </Route>

          {/* Fallback 404 */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      {/* Global Organization Footer */}
      <Footer />

      {/* Global Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '13px',
            fontWeight: 500,
            borderRadius: '16px',
            padding: '12px 18px',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
            border: '1px solid #e0f2fe',
          },
          success: {
            iconTheme: {
              primary: '#0ea5e9',
              secondary: '#ffffff',
            },
          },
          error: {
            iconTheme: {
              primary: '#e11d48',
              secondary: '#ffffff',
            },
          },
        }}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
