import { notifyError } from '@/lib/toast';

interface ApolloLikeError {
  message?: string;
  graphQLErrors?: ReadonlyArray<{ message?: string }>;
  networkError?: unknown;
}

export function getGraphQLErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (typeof error !== 'object' || error === null) return fallback;

  const apollo = error as ApolloLikeError;
  const gqlMessage = apollo.graphQLErrors?.[0]?.message;
  if (gqlMessage) return gqlMessage;
  if (apollo.message) return apollo.message;

  return fallback;
}

export function notifyMutationError(error: unknown, fallback: string): Error {
  const message = getGraphQLErrorMessage(error, fallback);
  notifyError(message);
  return error instanceof Error
    ? error
    : new Error(message, { cause: error });
}
