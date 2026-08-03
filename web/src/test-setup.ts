import '@testing-library/jest-dom/vitest';
import { toHaveNoViolations } from 'jest-axe';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Vi {
    interface Assertion {
      toHaveNoViolations: typeof toHaveNoViolations;
    }
  }
}

expect.extend(toHaveNoViolations);

// jsdom workers share Node's native BroadcastChannel namespace. Isolate test
// files by default; auth.test.ts installs an explicit in-memory channel when it
// verifies cross-tab session events.
vi.stubGlobal('BroadcastChannel', class TestBroadcastChannel {
  onmessage: ((event: MessageEvent) => void) | null = null;

  postMessage(): void {}

  close(): void {}
});
