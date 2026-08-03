import { ApolloLink, gql } from '@apollo/client/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { Observable } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSession } from '../auth';

const TEST_QUERY = gql`
  query Test {
    me {
      id
    }
  }
`;

const refreshedUser = {
  id: 'user-1',
  email: 'dentist@dentalcore.com',
  firstName: 'Carlos',
  lastName: 'Orozco',
  roles: ['ADMIN'],
  permissions: ['*'],
};

function unauthenticatedError() {
  return new CombinedGraphQLErrors({
    data: null,
    errors: [
      {
        message: 'Unauthorized',
        extensions: { code: 'UNAUTHENTICATED' },
      },
    ],
  });
}

function mockRefreshSuccess() {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: () =>
      Promise.resolve({
        data: {
          refresh: {
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
            user: refreshedUser,
          },
        },
      }),
  } as Response);
}

function execute(link: ApolloLink) {
  return new Promise<unknown>((resolve, reject) => {
    let latest: unknown;

    ApolloLink.execute(
      link,
      { query: TEST_QUERY },
      { client: {} as never },
    ).subscribe({
      next: (result) => {
        latest = result;
      },
      error: reject,
      complete: () => resolve(latest),
    });
  });
}

describe('refreshLink', () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/login');
    clearSession();

    const mod = await import('../refreshLink');
    mod.resetRefreshLinkStateForTests();
  });

  it('is an ApolloLink instance', async () => {
    const { refreshLink } = await import('../refreshLink');
    expect(refreshLink).toBeInstanceOf(ApolloLink);
  });

  it('refreshes once and retries the original operation', async () => {
    const { refreshLink } = await import('../refreshLink');
    mockRefreshSuccess();
    let attempts = 0;

    const terminal = new ApolloLink((operation) => {
      return new Observable((observer) => {
        attempts += 1;
        if (!operation.getContext().alreadyRetried) {
          observer.error(unauthenticatedError());
          return;
        }

        expect(operation.getContext().headers.authorization).toBe(
          'Bearer new-access',
        );
        observer.next({ data: { me: { id: 'user-1' } } });
        observer.complete();
      });
    });

    const result = await execute(ApolloLink.from([refreshLink, terminal]));

    expect(result).toEqual({ data: { me: { id: 'user-1' } } });
    expect(attempts).toBe(2);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('uses one refresh request for simultaneous unauthorized operations', async () => {
    const { refreshLink } = await import('../refreshLink');
    mockRefreshSuccess();

    const terminal = new ApolloLink((operation) => {
      return new Observable((observer) => {
        if (!operation.getContext().alreadyRetried) {
          observer.error(unauthenticatedError());
          return;
        }

        observer.next({ data: { me: { id: 'user-1' } } });
        observer.complete();
      });
    });
    const link = ApolloLink.from([refreshLink, terminal]);

    await Promise.all([execute(link), execute(link), execute(link)]);

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('does not refresh again when the retry is still unauthenticated', async () => {
    const { refreshLink } = await import('../refreshLink');
    mockRefreshSuccess();

    const terminal = new ApolloLink(() => {
      return new Observable((observer) => {
        observer.error(unauthenticatedError());
      });
    });

    await expect(execute(ApolloLink.from([refreshLink, terminal]))).rejects.toThrow(
      'Unauthorized',
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('clears session and Apollo cache when refresh fails', async () => {
    const { refreshLink, setApolloCacheClearer } = await import('../refreshLink');
    const clearCache = vi.fn(() => Promise.resolve());
    setApolloCacheClearer(clearCache);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          errors: [{ message: 'Session revoked' }],
        }),
    } as Response);

    const terminal = new ApolloLink(() => {
      return new Observable((observer) => {
        observer.error(unauthenticatedError());
      });
    });

    await expect(execute(ApolloLink.from([refreshLink, terminal]))).rejects.toThrow(
      'Session revoked',
    );
    expect(clearCache).toHaveBeenCalledTimes(1);
  });
});
