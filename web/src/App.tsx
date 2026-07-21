import { ApolloProvider } from '@apollo/client/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import PatientDirectoryPage from './pages/PatientDirectoryPage';
import AppointmentCalendarPage from './pages/AppointmentCalendarPage';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/patients" element={<ProtectedRoute><PatientDirectoryPage /></ProtectedRoute>} />
          <Route path="/schedule" element={<ProtectedRoute><AppointmentCalendarPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ApolloProvider>
  );
}

export default App;
