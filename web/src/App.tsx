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
import ClinicalRecordPage from './pages/ClinicalRecordPage';
import TreatmentPlanListPage from './pages/TreatmentPlanListPage';
import TreatmentPlanFormPage from './pages/TreatmentPlanFormPage';
import TreatmentPlanDetailPage from './pages/TreatmentPlanDetailPage';
import InventoryPage from './pages/InventoryPage';
import LaboratoryOrdersPage from './pages/LaboratoryOrdersPage';
import LaboratoryOrderFormPage from './pages/LaboratoryOrderFormPage';
import LaboratoryOrderDetailPage from './pages/LaboratoryOrderDetailPage';
import LaboratoriesPage from './pages/LaboratoriesPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/navigation/AppShell';
import { TooltipProvider } from '@/components/ui/tooltip';

function App() {
  return (
    <ErrorBoundary>
      <ApolloProvider client={apolloClient}>
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/patients" element={<PatientDirectoryPage />} />
                <Route path="/schedule" element={<AppointmentCalendarPage />} />
                <Route path="/staff" element={<StaffManagementPage />} />
                <Route path="/treatments" element={<TreatmentCatalogPage />} />
                <Route path="/settings" element={<ClinicSettingsPage />} />
                <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
                <Route path="/patients/:patientId/treatment-plans" element={<TreatmentPlanListPage />} />
                <Route path="/patients/:patientId/treatment-plans/new" element={<TreatmentPlanFormPage />} />
                <Route path="/patients/:patientId/treatment-plans/:planId" element={<TreatmentPlanDetailPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/lab" element={<LaboratoryOrdersPage />} />
                <Route path="/lab/new" element={<LaboratoryOrderFormPage />} />
                <Route path="/lab/laboratories" element={<LaboratoriesPage />} />
                <Route path="/lab/:orderId" element={<LaboratoryOrderDetailPage />} />
                <Route path="/lab/:orderId/edit" element={<LaboratoryOrderFormPage />} />
                </Route>
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </ApolloProvider>
    </ErrorBoundary>
  );
}

export default App;
