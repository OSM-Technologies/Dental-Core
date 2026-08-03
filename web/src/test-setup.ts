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
