import { ApolloClient, InMemoryCache, createHttpLink, ApolloLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { getAccessToken } from './auth';
import { refreshLink, setApolloCacheClearer } from './refreshLink';
import { getApiUrl } from './env';

const API_URL = getApiUrl();

const httpLink = createHttpLink({ uri: API_URL, credentials: 'include' });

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
