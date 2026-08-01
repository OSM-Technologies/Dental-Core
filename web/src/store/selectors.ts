import type { RootState } from './store';

export const selectSidebarCollapsed = (state: RootState) =>
  state.ui.sidebarCollapsed;

export const selectMobileNavigationOpen = (state: RootState) =>
  state.ui.mobileNavigationOpen;
