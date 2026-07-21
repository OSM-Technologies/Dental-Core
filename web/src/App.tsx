import { ApolloProvider } from '@apollo/client/react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AppShell } from './components/navigation/AppShell';

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
            {/* Pages are added as features are merged.
                The sidebar renders navigation regardless — pages render inside <Outlet /> */}
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ApolloProvider>
  );
}

export default App;
