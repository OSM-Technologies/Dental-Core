import { describe, it, expect } from 'vitest';
import { NAVIGATION, isActive } from '../NavConfig';

describe('NavConfig', () => {
  describe('NAVIGATION', () => {
    it('has 11 enabled items', () => {
      expect(NAVIGATION).toHaveLength(11);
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
      expect(paths).toContain('/reports');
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
        label: 'Auditoría',
        permission: 'audit_log.read',
        enabled: true,
      });
    });
  });

  describe('isActive', () => {
    it('matches exact dashboard path', () => {
      expect(isActive('/dashboard', '/dashboard')).toBe(true);
    });

    it('does not match /dashboard for other paths', () => {
      expect(isActive('/dashboard', '/patients')).toBe(false);
    });

    it('matches /patients prefix for child routes', () => {
      expect(isActive('/patients', '/patients')).toBe(true);
      expect(isActive('/patients', '/patients/123/records')).toBe(true);
      expect(isActive('/patients', '/patients/456/treatment-plans')).toBe(true);
      expect(isActive('/patients', '/patients/789/treatment-plans/new')).toBe(true);
    });

    it('does not match /patients prefix on unrelated routes', () => {
      expect(isActive('/patients', '/patient')).toBe(false);
    });

    it('keeps access control exact when audit logs are active', () => {
      expect(isActive('/access', '/access/audit-logs')).toBe(false);
      expect(isActive('/access/audit-logs', '/access/audit-logs')).toBe(true);
    });

    it('does not match unrelated paths', () => {
      expect(isActive('/staff', '/treatments')).toBe(false);
    });

    it('access and audit are never simultaneously active', () => {
      expect(isActive('/access', '/access/audit-logs')).toBe(false);
      expect(isActive('/access/audit-logs', '/access')).toBe(false);
      expect(isActive('/access', '/access')).toBe(true);
      expect(isActive('/access/audit-logs', '/access/audit-logs')).toBe(true);
    });

    it('matches /lab prefix for child routes', () => {
      expect(isActive('/lab', '/lab')).toBe(true);
      expect(isActive('/lab', '/lab/laboratories')).toBe(true);
      expect(isActive('/lab', '/lab/123')).toBe(true);
    });

    it('does not match accidental prefix collisions', () => {
      expect(isActive('/settings', '/setting')).toBe(false);
      expect(isActive('/inventory', '/inventory-extra')).toBe(false);
    });
  });
});
