import { describe, it, expect } from 'vitest';
import {
  uiReducer,
  toggleSidebar,
  setSidebarCollapsed,
  openMobileNavigation,
  closeMobileNavigation,
  setMobileNavigationOpen,
} from '../uiSlice';

describe('uiSlice', () => {
  const initialState = {
    sidebarCollapsed: false,
    mobileNavigationOpen: false,
  };

  it('returns initial state', () => {
    expect(uiReducer(undefined, { type: '@@INIT' })).toEqual(initialState);
  });

  it('toggleSidebar toggles collapsed', () => {
    const after = uiReducer(initialState, toggleSidebar());
    expect(after.sidebarCollapsed).toBe(true);

    const back = uiReducer(after, toggleSidebar());
    expect(back.sidebarCollapsed).toBe(false);
  });

  it('setSidebarCollapsed sets value', () => {
    expect(uiReducer(initialState, setSidebarCollapsed(true)).sidebarCollapsed).toBe(true);
    expect(uiReducer(initialState, setSidebarCollapsed(false)).sidebarCollapsed).toBe(false);
  });

  it('openMobileNavigation sets to true', () => {
    const after = uiReducer(initialState, openMobileNavigation());
    expect(after.mobileNavigationOpen).toBe(true);
  });

  it('closeMobileNavigation sets to false', () => {
    const open = uiReducer(initialState, openMobileNavigation());
    const after = uiReducer(open, closeMobileNavigation());
    expect(after.mobileNavigationOpen).toBe(false);
  });

  it('setMobileNavigationOpen sets value', () => {
    expect(uiReducer(initialState, setMobileNavigationOpen(true)).mobileNavigationOpen).toBe(true);
    expect(uiReducer(initialState, setMobileNavigationOpen(false)).mobileNavigationOpen).toBe(false);
  });
});
