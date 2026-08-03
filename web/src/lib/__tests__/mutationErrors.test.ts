import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getGraphQLErrorMessage,
  notifyMutationError,
} from '../mutationErrors';

const toastMock = vi.hoisted(() => ({
  error: vi.fn(),
}));

vi.mock('@/lib/toast', () => ({
  notifySuccess: vi.fn(),
  notifyError: toastMock.error,
}));

describe('mutationErrors', () => {
  beforeEach(() => {
    toastMock.error.mockClear();
  });

  describe('getGraphQLErrorMessage', () => {
    it('extracts the first graphQLError message', () => {
      const error = {
        graphQLErrors: [
          { message: 'Time conflict: 2026-01-01 - 2026-01-02' },
          { message: 'Second error' },
        ],
      };
      expect(getGraphQLErrorMessage(error, 'fallback')).toBe(
        'Time conflict: 2026-01-01 - 2026-01-02',
      );
    });

    it('falls back to the top-level message', () => {
      expect(getGraphQLErrorMessage(new Error('Network error'), 'fb')).toBe(
        'Network error',
      );
    });

    it('uses the fallback for non-object errors', () => {
      expect(getGraphQLErrorMessage(null, 'fallback')).toBe('fallback');
      expect(getGraphQLErrorMessage('string-error', 'fallback')).toBe(
        'fallback',
      );
    });

    it('uses the fallback when no message is present', () => {
      expect(getGraphQLErrorMessage({}, 'fallback')).toBe('fallback');
    });
  });

  describe('notifyMutationError', () => {
    it('shows a toast with the extracted message and returns an Error to re-throw', () => {
      const error = {
        graphQLErrors: [{ message: 'Insufficient stock' }],
      };

      const result = notifyMutationError(error, 'fallback');

      expect(result).toBeInstanceOf(Error);
      expect(result.message).toBe('Insufficient stock');
      expect(toastMock.error).toHaveBeenCalledWith('Insufficient stock');
    });

    it('shows the fallback message and returns an Error for unknown errors', () => {
      const result = notifyMutationError(null, 'No se pudo guardar.');

      expect(result).toBeInstanceOf(Error);
      expect(result.message).toBe('No se pudo guardar.');
      expect(toastMock.error).toHaveBeenCalledWith('No se pudo guardar.');
    });

    it('returns the original Error instance unchanged', () => {
      const original = new Error('Original failure');
      const result = notifyMutationError(original, 'fallback');

      expect(result).toBe(original);
      expect(toastMock.error).toHaveBeenCalledWith('Original failure');
    });
  });
});
