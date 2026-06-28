import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import ToastContainer from './components/ToastContainer';

// Feature Views
import Login from './features/auth/Login';
import RegisterOwner from './features/auth/RegisterOwner';
import ForgotPassword from './features/auth/ForgotPassword';
import ResetPassword from './features/auth/ResetPassword';
import VerifyEmail from './features/auth/VerifyEmail';

// Internal Views
import Dashboard from './features/dashboard/Dashboard';
import MembersPage from './pages/members';
import MembershipsPage from './pages/memberships';
import AttendancePage from './pages/attendance';
import POSPage from './pages/pos';
import InventoryPage from './pages/inventory';
import FinancePage from './pages/finance';
import EmployeesPage from './pages/employees';
import SettingsPage from './pages/settings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
          />
          <Route
            path="/register-owner"
            element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterOwner />}
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Protected Routes nested within the Dashboard Shell */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/members" element={<MembersPage />} />
              <Route path="/memberships" element={<MembershipsPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/pos" element={<POSPage />} />
              <Route path="/inventory" element={<InventoryPage />} />
              <Route path="/finance" element={<FinancePage />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Fallbacks */}
          <Route
            path="*"
            element={<Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />}
          />
        </Routes>
      </BrowserRouter>
      
      {/* Toast notifications portal */}
      <ToastContainer />
    </QueryClientProvider>
  );
};

export default App;
