import {
  ApolloClient,
  InMemoryCache,
  createHttpLink,
  ApolloLink,
  type FieldPolicy,
} from '@apollo/client';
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

interface PageResult {
  items: unknown[];
  total: number;
  skip: number;
  take: number;
}

function paginatedFieldPolicy(): FieldPolicy<PageResult, PageResult> {
  return {
    merge(existing = { items: [], total: 0, skip: 0, take: 0 }, incoming) {
      // A fresh page (skip 0) replaces the list; fetchMore appends.
      if (incoming.skip === 0) return incoming;
      return {
        ...incoming,
        items: [...existing.items, ...incoming.items],
      };
    },
  };
}

export const apolloClient = new ApolloClient({
  link: ApolloLink.from([refreshLink, authLink.concat(httpLink)]),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          patients: {
            ...paginatedFieldPolicy(),
            keyArgs: ['filter'],
          },
          laboratoryOrders: {
            ...paginatedFieldPolicy(),
            keyArgs: ['filter'],
          },
          auditLogs: {
            ...paginatedFieldPolicy(),
            keyArgs: ['filter'],
          },
          treatmentPlansByPatient: {
            ...paginatedFieldPolicy(),
            keyArgs: ['patientId', 'filter'],
          },
        },
      },
    },
  }),
});

setApolloCacheClearer(() => apolloClient.clearStore());
