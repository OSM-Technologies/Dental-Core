import type { ApolloLink } from '@apollo/client/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { onError } from '@apollo/client/link/error';
import { Observable } from 'rxjs';
import { clearSession, refreshSession } from './auth';

let refreshPromise: Promise<string> | null = null;
let apolloCacheClearer: (() => Promise<unknown> | unknown) | null = null;

export function setApolloCacheClearer(
  clearer: () => Promise<unknown> | unknown,
): void {
  apolloCacheClearer = clearer;
}

export function resetRefreshLinkStateForTests(): void {
  refreshPromise = null;
  apolloCacheClearer = null;
}

function errorMatchesUnauthenticated(error: {
  message?: string;
  extensions?: Record<string, unknown>;
}): boolean {
  return (
    error.extensions?.code === 'UNAUTHENTICATED' ||
    error.message?.includes('Unauthorized') ||
    error.message?.includes('Invalid or expired token') ||
    error.message?.includes('No token provided') ||
    false
  );
}

function isUnauthenticatedError(error: unknown): boolean {
  if (CombinedGraphQLErrors.is(error)) {
    return error.errors.some(errorMatchesUnauthenticated);
  }

  const maybeLegacyError = error as {
    graphQLErrors?: ReadonlyArray<{
      message?: string;
      extensions?: Record<string, unknown>;
    }>;
    message?: string;
    extensions?: Record<string, unknown>;
  };

  return (
    maybeLegacyError.graphQLErrors?.some(errorMatchesUnauthenticated) ||
    errorMatchesUnauthenticated(maybeLegacyError)
  );
}

function getRefreshPromise(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = refreshSession()
      .then((session) => session.accessToken)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function clearAfterRefreshFailure(): Promise<void> {
  clearSession();
  await apolloCacheClearer?.();
  // Hard navigation required — this is called from Apollo link outside React tree
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export const refreshLink = onError(({ error, operation, forward }) => {
  if (!isUnauthenticatedError(error)) return;

  if (operation.getContext().alreadyRetried) {
    return new Observable<ApolloLink.Result>((observer) => {
      clearAfterRefreshFailure()
        .catch(() => undefined)
        .finally(() => observer.error(error));
    });
  }

  return new Observable<ApolloLink.Result>((observer) => {
    getRefreshPromise()
      .then((newToken) => {
        operation.setContext(
          ({ headers = {} }: { headers?: Record<string, string> }) => ({
            alreadyRetried: true,
            headers: {
              ...headers,
              authorization: `Bearer ${newToken}`,
            },
          }),
        );

        forward(operation).subscribe({
          next: (result) => observer.next(result),
          error: (retryError) => {
            if (!isUnauthenticatedError(retryError)) {
              observer.error(retryError);
              return;
            }

            clearAfterRefreshFailure()
              .catch(() => undefined)
              .finally(() => observer.error(retryError));
          },
          complete: () => observer.complete(),
        });
      })
      .catch((refreshError) => {
        clearAfterRefreshFailure()
          .catch(() => undefined)
          .finally(() => observer.error(refreshError));
      });
  });
});
