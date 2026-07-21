import { Observable } from '@apollo/client/core';
import { onError } from '@apollo/client/link/error';
import { gql, type ServerError, type ServerParseError } from '@apollo/client';

interface ErrorContext {
  graphQLErrors?: ReadonlyArray<{ message: string; extensions?: Record<string, unknown> }>;
  networkError?: Error | ServerError | ServerParseError | null;
  operation: Parameters<Parameters<typeof onError>[0]>[0]['operation'];
  forward: Parameters<Parameters<typeof onError>[0]>[0]['forward'];
}

const REFRESH_MUTATION = gql`
  mutation Refresh($input: RefreshInput!) {
    refresh(input: $input) {
      accessToken
      refreshToken
      user { id email roles permissions }
    }
  }
`;

interface RefreshResponse {
  refresh: {
    accessToken: string;
    refreshToken: string;
  };
}

let isRefreshing = false;
let pendingRequests: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

function resolvePendingRequests(token: string | null, error: Error | null) {
  pendingRequests.forEach(({ resolve, reject }) => {
    if (token) resolve(token);
    else if (error) reject(error);
  });
  pendingRequests = [];
}

async function refreshAccessToken(): Promise<string> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) throw new Error('No refresh token available');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/graphql';

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: REFRESH_MUTATION.loc?.source.body,
      variables: { input: { refreshToken } },
    }),
  });

  const json = await response.json();

  if (json.errors) {
    throw new Error(json.errors[0]?.message || 'Refresh failed');
  }

  const data = json.data as RefreshResponse;
  localStorage.setItem('accessToken', data.refresh.accessToken);
  localStorage.setItem('refreshToken', data.refresh.refreshToken);
  return data.refresh.accessToken;
}

function redirectToLogin() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  window.location.href = '/login';
}

const networkErrors = [
  'Failed to fetch',
  'Network request failed',
  'NetworkError',
];

function isNetworkError(message: string): boolean {
  return networkErrors.some((err) => message.includes(err));
}

export const refreshLink = onError((ctx: ErrorContext) => {
  const { graphQLErrors, networkError, operation, forward } = ctx;

  const hasUnauthorized = graphQLErrors?.some(
    (err: { message: string; extensions?: Record<string, unknown> }) =>
      err.extensions?.code === 'UNAUTHENTICATED' ||
      err.message?.includes('Unauthorized') ||
      err.message?.includes('Invalid or expired token') ||
      err.message?.includes('No token provided'),
  );

  const isNetwork = networkError && isNetworkError((networkError as Error).message);

  if (hasUnauthorized || isNetwork) {
    if (isNetwork) {
      redirectToLogin();
      return;
    }

    return new Observable((observer) => {
      const retryOperation = (token: string) => {
        operation.setContext(({ headers = {} }: { headers?: Record<string, string> }) => ({
          headers: {
            ...headers,
            authorization: `Bearer ${token}`,
          },
        }));
        forward(operation).subscribe({
          next: (result) => {
            observer.next(result);
            observer.complete();
          },
          error: (err) => observer.error(err),
        });
      };

      if (!isRefreshing) {
        isRefreshing = true;
        refreshAccessToken()
          .then((newToken) => {
            isRefreshing = false;
            resolvePendingRequests(newToken, null);
            retryOperation(newToken);
          })
          .catch((error) => {
            isRefreshing = false;
            resolvePendingRequests(null, error);
            redirectToLogin();
            observer.error(error);
          });
      } else {
        pendingRequests.push({
          resolve: (token: string) => retryOperation(token),
          reject: (error: Error) => {
            redirectToLogin();
            observer.error(error);
          },
        });
      }
    });
  }
});
