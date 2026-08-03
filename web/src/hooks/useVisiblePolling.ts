import { useEffect, useRef } from 'react';

interface VisiblePollingOptions {
  enabled?: boolean;
  intervalMs?: number;
  paused?: boolean;
}

export function useVisiblePolling(
  refetch: () => Promise<unknown> | unknown,
  {
    enabled = true,
    intervalMs = 10_000,
    paused = false,
  }: VisiblePollingOptions = {},
): void {
  const refetchRef = useRef(refetch);
  const pausedRef = useRef(paused);
  const requestInFlight = useRef(false);

  useEffect(() => {
    refetchRef.current = refetch;
    pausedRef.current = paused;
  }, [refetch, paused]);

  useEffect(() => {
    if (!enabled) return;

    let disposed = false;
    const tick = async () => {
      if (
        disposed ||
        pausedRef.current ||
        requestInFlight.current ||
        document.hidden
      ) {
        return;
      }
      requestInFlight.current = true;
      try {
        await refetchRef.current();
      } catch {
        // The query hook exposes the request error to the page.
      } finally {
        requestInFlight.current = false;
      }
    };
    const handleVisibility = () => {
      if (!document.hidden) void tick();
    };
    const handleFocus = () => void tick();
    const interval = window.setInterval(() => void tick(), intervalMs);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      disposed = true;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [enabled, intervalMs]);
}
