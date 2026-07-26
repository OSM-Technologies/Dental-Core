import { describe, it, expect } from 'vitest';
import { NAVIGATION, FUTURE_NAV, isActive } from '../NavConfig';

describe('NavConfig', () => {
  describe('NAVIGATION', () => {
    it('has 10 enabled items', () => {
      expect(NAVIGATION).toHaveLength(10);
      expect(NAVIGATION.every((n) => n.enabled)).toBe(true);
    });

    it('each item has label, path, icon, and permission rule', () => {
      for (const item of NAVIGATION) {
        expect(item.label).toBeTruthy();
        expect(item.path).toMatch(/^\//);
        expect(item.icon).toBeDefined();
        expect(
          Boolean(item.permission || item.anyPermissions || item.allPermissions),
        ).toBe(true);
      }
    });

    it('has expected paths', () => {
      const paths = NAVIGATION.map((n) => n.path);
      expect(paths).toContain('/dashboard');
      expect(paths).toContain('/patients');
      expect(paths).toContain('/schedule');
      expect(paths).toContain('/staff');
      expect(paths).toContain('/treatments');
      expect(paths).toContain('/lab');
      expect(paths).toContain('/access');
      expect(paths).toContain('/access/audit-logs');
      expect(paths).toContain('/settings');
    });

    it('enables laboratory orders with PBAC permission', () => {
      expect(NAVIGATION.find((n) => n.path === '/lab')).toMatchObject({
        label: 'Laboratorio',
        permission: 'laboratory_order.read',
        enabled: true,
      });
    });

    it('enables audit logs with audit permission', () => {
      expect(NAVIGATION.find((n) => n.path === '/access/audit-logs')).toMatchObject({
        label: 'Auditoria',
        permission: 'audit_log.read',
        enabled: true,
      });
    });
  });

  describe('FUTURE_NAV', () => {
    it('has 2 disabled items', () => {
      expect(FUTURE_NAV).toHaveLength(2);
      expect(FUTURE_NAV.every((n) => !n.enabled)).toBe(true);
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

    it('keeps access control exact when audit logs are active', () => {
      expect(isActive('/access', '/access/audit-logs')).toBe(false);
      expect(isActive('/access/audit-logs', '/access/audit-logs')).toBe(true);
    });

    it('does not match unrelated paths', () => {
      expect(isActive('/staff', '/treatments')).toBe(false);
    });
  });
});
