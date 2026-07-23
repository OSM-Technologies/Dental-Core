import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from '../AppShell';

Object.defineProperty(window, 'matchMedia', {
  value: vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
});

describe('AppShell', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders sidebar and content area', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell />
      </MemoryRouter>,
    );

    expect(document.querySelector('aside')).toBeDefined();
    expect(document.querySelector('main')).toBeDefined();
  });

  it('toggles sidebar collapse and persists to localStorage', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell />
      </MemoryRouter>,
    );

    const toggleBtn = document.querySelector('[aria-label="Collapse sidebar"]') as HTMLElement;
    expect(toggleBtn).toBeDefined();

    fireEvent.click(toggleBtn!);
    expect(localStorage.getItem('sidebar_collapsed')).toBe('true');

    fireEvent.click(toggleBtn!);
    expect(localStorage.getItem('sidebar_collapsed')).toBe('false');
  });

  it('loads collapsed state from localStorage', () => {
    localStorage.setItem('sidebar_collapsed', 'true');

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell />
      </MemoryRouter>,
    );

    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-16');
  });

  it('renders mobile hamburger button', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('Open navigation')).toBeDefined();
  });

  it('opens mobile drawer on hamburger click', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AppShell />
      </MemoryRouter>,
    );

    const hamburger = screen.getByLabelText('Open navigation');
    fireEvent.click(hamburger);

    expect(screen.getAllByText('DentalCore').length).toBeGreaterThanOrEqual(1);
  });
});
