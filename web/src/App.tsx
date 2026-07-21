import { ApolloProvider } from '@apollo/client/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ClinicSettingsPage from './pages/ClinicSettingsPage';
import StaffManagementPage from './pages/StaffManagementPage';
import TreatmentCatalogPage from './pages/TreatmentCatalogPage';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><ClinicSettingsPage /></ProtectedRoute>} />
          <Route path="/staff" element={<ProtectedRoute><StaffManagementPage /></ProtectedRoute>} />
          <Route path="/treatments" element={<ProtectedRoute><TreatmentCatalogPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ApolloProvider>
  );
}

export default App;
