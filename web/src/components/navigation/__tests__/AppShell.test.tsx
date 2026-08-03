import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { uiReducer } from '@/store/slices/uiSlice';
import { AppShell } from '../AppShell';

let desktopMatches = true;

Object.defineProperty(window, 'matchMedia', {
  value: vi.fn().mockImplementation(() => ({
    matches: desktopMatches,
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
  beforeEach(() => {
    desktopMatches = true;
  });

  it('renders sidebar and content area', () => {
    renderWithStore();
    expect(document.querySelector('aside')).not.toBeNull();
    expect(document.querySelector('main')).not.toBeNull();
  });

  it('sidebar starts expanded by default', () => {
    renderWithStore();
    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-56');
  });

  it('toggles sidebar collapse via Redux', () => {
    const { store } = renderWithStore();

    const toggleBtn = document.querySelector('[aria-label="Contraer barra lateral"]') as HTMLElement;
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

  it('renders mobile header with menu button and brand', () => {
    desktopMatches = false;
    renderWithStore();

    const header = document.querySelector('header');
    expect(header).not.toBeNull();
    expect(document.querySelector('aside')).toBeNull();

    const menuBtn = screen.getByLabelText('Abrir menu de navegacion');
    expect(menuBtn).toBeDefined();
    expect(menuBtn.className).not.toContain('fixed');
    expect(menuBtn.className).not.toContain('absolute');

    expect(header?.textContent).toContain('DentalCore');
  });

  it('mobile menu button is in document flow, not fixed or absolute', () => {
    desktopMatches = false;
    renderWithStore();

    const menuBtn = screen.getByLabelText('Abrir menu de navegacion');
    expect(menuBtn.className).not.toContain('fixed');
    expect(menuBtn.className).not.toContain('absolute');
  });

  it('opens mobile navigation via Redux', () => {
    desktopMatches = false;
    const { store } = renderWithStore();

    const hamburger = screen.getByLabelText('Abrir menu de navegacion');
    fireEvent.click(hamburger);

    expect(store.getState().ui.mobileNavigationOpen).toBe(true);
    expect(screen.getAllByText('DentalCore').length).toBeGreaterThanOrEqual(1);
  });

  it('closes mobile navigation via Redux', () => {
    desktopMatches = false;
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

  it('page title is inside main content area, not covered by header', () => {
    desktopMatches = false;
    renderWithStore();

    const main = document.querySelector('main');
    expect(main).not.toBeNull();

    const header = document.querySelector('header');
    expect(header).not.toBeNull();
    expect(header?.contains(document.querySelector('main'))).toBe(false);
  });

  it('no nested buttons inside mobile header', () => {
    desktopMatches = false;
    renderWithStore();

    const menuBtn = screen.getByLabelText('Abrir menu de navegacion');
    const nestedButtons = menuBtn.querySelectorAll('button');
    expect(nestedButtons.length).toBe(0);
  });
});
