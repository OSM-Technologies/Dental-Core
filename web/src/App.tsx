import { ApolloProvider } from '@apollo/client/react';
import { apolloClient } from './lib/apollo';
import Login from './pages/Login';
import './App.css';

function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <Login />
    </ApolloProvider>
  );
}

export default App;
