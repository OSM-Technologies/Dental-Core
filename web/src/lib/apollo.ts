import { ApolloClient, InMemoryCache, createHttpLink, ApolloLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { getAccessToken } from './auth';
import { refreshLink, setApolloCacheClearer } from './refreshLink';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/graphql';

const httpLink = createHttpLink({ uri: API_URL });

const authLink = setContext((_, { headers }) => {
  const token = getAccessToken();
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

setApolloCacheClearer(() => apolloClient.clearStore());
