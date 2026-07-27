import { createSlice } from '@reduxjs/toolkit';

interface UiState {
  sidebarCollapsed: boolean;
  mobileNavigationOpen: boolean;
}

const initialState: UiState = {
  sidebarCollapsed: false,
  mobileNavigationOpen: false,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action) {
      state.sidebarCollapsed = action.payload;
    },
    openMobileNavigation(state) {
      state.mobileNavigationOpen = true;
    },
    closeMobileNavigation(state) {
      state.mobileNavigationOpen = false;
    },
    setMobileNavigationOpen(state, action) {
      state.mobileNavigationOpen = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  openMobileNavigation,
  closeMobileNavigation,
  setMobileNavigationOpen,
} = uiSlice.actions;
export const uiReducer = uiSlice.reducer;
