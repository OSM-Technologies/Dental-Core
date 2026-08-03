import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVisiblePolling } from '../useVisiblePolling';

describe('useVisiblePolling', () => {
  const originalHidden = Object.getOwnPropertyDescriptor(document, 'hidden');

  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalHidden) {
      Object.defineProperty(document, 'hidden', originalHidden);
    }
  });

  it('polls every ten seconds only while visible and refetches on return', async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    const { unmount } = renderHook(() => useVisiblePolling(refetch));

    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(refetch).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: true,
    });
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(refetch).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: false,
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
    expect(refetch).toHaveBeenCalledTimes(2);

    unmount();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(refetch).toHaveBeenCalledTimes(2);
  });

  it('does not poll during a mutation or duplicate an in-flight request', async () => {
    let resolveRequest: (() => void) | undefined;
    const refetch = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const { rerender } = renderHook(
      ({ paused }) => useVisiblePolling(refetch, { paused }),
      { initialProps: { paused: true } },
    );

    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(refetch).not.toHaveBeenCalled();

    rerender({ paused: false });
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(refetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest?.();
      await Promise.resolve();
    });
  });

  it('continues polling after a refetch error without leaking a rejection', async () => {
    const refetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('temporary network failure'))
      .mockResolvedValue(undefined);
    renderHook(() => useVisiblePolling(refetch));

    await act(() => vi.advanceTimersByTimeAsync(10_000));
    await act(() => vi.advanceTimersByTimeAsync(10_000));

    expect(refetch).toHaveBeenCalledTimes(2);
  });
});
