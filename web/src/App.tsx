import { ApolloProvider } from '@apollo/client/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import DashboardPage from './pages/Dashboard';
import PatientDirectoryPage from './pages/PatientDirectoryPage';
import ClinicSettingsPage from './pages/ClinicSettingsPage';
import StaffManagementPage from './pages/StaffManagementPage';
import TreatmentCatalogPage from './pages/TreatmentCatalogPage';
import AppointmentCalendarPage from './pages/AppointmentCalendarPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <ApolloProvider client={apolloClient}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/patients" element={<ProtectedRoute><PatientDirectoryPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><ClinicSettingsPage /></ProtectedRoute>} />
            <Route path="/staff" element={<ProtectedRoute><StaffManagementPage /></ProtectedRoute>} />
            <Route path="/treatments" element={<ProtectedRoute><TreatmentCatalogPage /></ProtectedRoute>} />
            <Route path="/schedule" element={<ProtectedRoute><AppointmentCalendarPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ApolloProvider>
    </ErrorBoundary>
  );
}

export default App;
