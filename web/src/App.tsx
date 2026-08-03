import { ApolloProvider } from '@apollo/client/react';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import DashboardPage from './pages/Dashboard';
import ReportsPage from './pages/ReportsPage';
import PatientDirectoryPage from './pages/PatientDirectoryPage';
import PatientDetailPage from './pages/PatientDetailPage';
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
import AccessControlPage from './pages/AccessControlPage';
import AuditLogsPage from './pages/AuditLogsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PermissionRoute, ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/navigation/AppShell';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from 'sonner';

function App() {
  return (
    <ErrorBoundary>
      <Toaster position="bottom-right" richColors closeButton />
      <ApolloProvider client={apolloClient}>
        <TooltipProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Navigate to="/dashboard" replace />
                  </ProtectedRoute>
                }
              />
              <Route path="/change-password" element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
              <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
                <Route path="/dashboard" element={<PermissionRoute permission="dashboard.read"><DashboardPage /></PermissionRoute>} />
                <Route path="/reports" element={<PermissionRoute permission="report.read"><ReportsPage /></PermissionRoute>} />
                <Route path="/patients" element={<PermissionRoute permission="patient.read"><PatientDirectoryPage /></PermissionRoute>} />
                <Route path="/patients/:patientId" element={<PermissionRoute permission="patient.read"><PatientDetailPage /></PermissionRoute>} />
                <Route path="/schedule" element={<PermissionRoute permission="appointment.read"><AppointmentCalendarPage /></PermissionRoute>} />
                <Route path="/staff" element={<PermissionRoute permission="staff.read"><StaffManagementPage /></PermissionRoute>} />
                <Route path="/treatments" element={<PermissionRoute permission="treatment.read"><TreatmentCatalogPage /></PermissionRoute>} />
                <Route path="/settings" element={<PermissionRoute permission="clinic_settings.read"><ClinicSettingsPage /></PermissionRoute>} />
                <Route path="/access" element={<PermissionRoute allPermissions={['role.read', 'permission.read', 'user.read']}><AccessControlPage /></PermissionRoute>} />
                <Route path="/access/audit-logs" element={<PermissionRoute permission="audit_log.read"><AuditLogsPage /></PermissionRoute>} />
                <Route path="/patients/:patientId/records" element={<PermissionRoute permission="clinical_record.read"><ClinicalRecordPage /></PermissionRoute>} />
                <Route path="/patients/:patientId/treatment-plans" element={<PermissionRoute permission="treatment_plan.read"><TreatmentPlanListPage /></PermissionRoute>} />
                <Route path="/patients/:patientId/treatment-plans/new" element={<PermissionRoute permission="treatment_plan.create"><TreatmentPlanFormPage /></PermissionRoute>} />
                <Route path="/patients/:patientId/treatment-plans/:planId" element={<PermissionRoute permission="treatment_plan.read"><TreatmentPlanDetailPage /></PermissionRoute>} />
                <Route path="/inventory" element={<PermissionRoute permission="inventory.read"><InventoryPage /></PermissionRoute>} />
                <Route path="/lab" element={<PermissionRoute permission="laboratory_order.read"><LaboratoryOrdersPage /></PermissionRoute>} />
                <Route path="/lab/new" element={<PermissionRoute permission="laboratory_order.create"><LaboratoryOrderFormPage /></PermissionRoute>} />
                <Route path="/lab/laboratories" element={<PermissionRoute permission="laboratory.read"><LaboratoriesPage /></PermissionRoute>} />
                <Route path="/lab/:orderId" element={<PermissionRoute permission="laboratory_order.read"><LaboratoryOrderDetailPage /></PermissionRoute>} />
                <Route path="/lab/:orderId/edit" element={<PermissionRoute permission="laboratory_order.update"><LaboratoryOrderFormPage /></PermissionRoute>} />
                <Route path="*" element={<NotFoundPage />} />
                </Route>
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </ApolloProvider>
    </ErrorBoundary>
  );
}

export default App;
