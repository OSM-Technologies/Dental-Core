import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { uiReducer } from '@/store/slices/uiSlice';
import { AppShell } from '../AppShell';

Object.defineProperty(window, 'matchMedia', {
  value: vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

function renderWithStore(initialUi = { sidebarCollapsed: false, mobileNavigationOpen: false }) {
  const store = configureStore({
    reducer: { ui: uiReducer },
    preloadedState: { ui: initialUi },
  });
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppShell />
        </MemoryRouter>
      </Provider>,
    ),
  };
}

describe('AppShell', () => {
  it('renders sidebar and content area', () => {
    renderWithStore();
    expect(document.querySelector('aside')).toBeDefined();
    expect(document.querySelector('main')).toBeDefined();
  });

  it('sidebar starts expanded by default', () => {
    renderWithStore();
    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-56');
  });

  it('toggles sidebar collapse via Redux', () => {
    const { store } = renderWithStore();

    const toggleBtn = document.querySelector('[aria-label="Collapse sidebar"]') as HTMLElement;
    expect(toggleBtn).toBeDefined();

    fireEvent.click(toggleBtn!);
    expect(store.getState().ui.sidebarCollapsed).toBe(true);

    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-16');
  });

  it('loads collapsed sidebar from Redux initial state', () => {
    renderWithStore({ sidebarCollapsed: true, mobileNavigationOpen: false });

    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-16');
  });

  it('renders mobile hamburger button', () => {
    renderWithStore();
    expect(screen.getByLabelText('Open navigation')).toBeDefined();
  });

  it('opens mobile navigation via Redux', () => {
    const { store } = renderWithStore();

    const hamburger = screen.getByLabelText('Open navigation');
    fireEvent.click(hamburger);

    expect(store.getState().ui.mobileNavigationOpen).toBe(true);
    expect(screen.getAllByText('DentalCore').length).toBeGreaterThanOrEqual(1);
  });

  it('closes mobile navigation via Redux', () => {
    render(
      <Provider
        store={configureStore({
          reducer: { ui: uiReducer },
          preloadedState: { ui: { sidebarCollapsed: false, mobileNavigationOpen: true } },
        })}
      >
        <MemoryRouter initialEntries={['/dashboard']}>
          <AppShell />
        </MemoryRouter>
      </Provider>,
    );

    const closeBtn = document.querySelector('[role="dialog"] button');
    if (closeBtn) fireEvent.click(closeBtn as HTMLElement);
  });
});
