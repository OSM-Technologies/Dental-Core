import { ApolloClient, InMemoryCache, createHttpLink, ApolloLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { refreshLink } from './refreshLink';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/graphql';

const httpLink = createHttpLink({ uri: API_URL });

const authLink = setContext((_, { headers }) => {
  // TODO: Consider migrating from localStorage to httpOnly cookies for token storage.
  // localStorage is vulnerable to XSS attacks. This requires backend changes
  // (Set-Cookie with httpOnly + secure flags) and a CSRF protection strategy.
  const token = localStorage.getItem('accessToken');
  return {
    headers: {
      ...headers,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
  };
});

export const apolloClient = new ApolloClient({
  link: ApolloLink.from([refreshLink, authLink.concat(httpLink)]),
  cache: new InMemoryCache(),
});
