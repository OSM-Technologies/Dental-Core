import { describe, it, expect } from 'vitest';
import { NAVIGATION, FUTURE_NAV, isActive } from '../NavConfig';

describe('NavConfig', () => {
  describe('NAVIGATION', () => {
    it('has 6 enabled items', () => {
      expect(NAVIGATION).toHaveLength(6);
      expect(NAVIGATION.every((n) => n.enabled)).toBe(true);
    });

    it('each item has label, path, icon, and permission', () => {
      for (const item of NAVIGATION) {
        expect(item.label).toBeTruthy();
        expect(item.path).toMatch(/^\//);
        expect(item.icon).toBeDefined();
        expect(item.permission).toBeTruthy();
      }
    });

    it('has expected paths', () => {
      const paths = NAVIGATION.map((n) => n.path);
      expect(paths).toContain('/dashboard');
      expect(paths).toContain('/patients');
      expect(paths).toContain('/schedule');
      expect(paths).toContain('/staff');
      expect(paths).toContain('/treatments');
      expect(paths).toContain('/settings');
    });
  });

  describe('FUTURE_NAV', () => {
    it('has 4 items with at least 3 disabled', () => {
      expect(FUTURE_NAV).toHaveLength(4);
      expect(FUTURE_NAV.filter((n) => !n.enabled).length).toBeGreaterThanOrEqual(3);
    });

    it('each item has label, path, and icon', () => {
      for (const item of FUTURE_NAV) {
        expect(item.label).toBeTruthy();
        expect(item.path).toMatch(/^\//);
        expect(item.icon).toBeDefined();
      }
    });
  });

  describe('isActive', () => {
    it('matches exact dashboard path', () => {
      expect(isActive('/dashboard', '/dashboard')).toBe(true);
    });

    it('does not match /dashboard for other paths', () => {
      expect(isActive('/dashboard', '/patients')).toBe(false);
    });

    it('matches prefix for sub-paths', () => {
      expect(isActive('/patients', '/patients')).toBe(true);
    });

    it('does not match unrelated paths', () => {
      expect(isActive('/staff', '/treatments')).toBe(false);
    });
  });
});
