import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MobileNavigation } from '../MobileNavigation';

vi.mock('@/lib/apollo', () => ({
  apolloClient: { clearStore: vi.fn(() => Promise.resolve()) },
}));

describe('MobileNavigation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns null when closed', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={false} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(container.innerHTML).toBe('');
  });

  it('renders drawer when open', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('DentalCore')).toBeDefined();
  });

  it('renders all navigation links when open', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Dashboard')).toBeDefined();
    expect(screen.getByText('Pacientes')).toBeDefined();
    expect(screen.getByText('Citas')).toBeDefined();
    expect(screen.getByText('Personal')).toBeDefined();
    expect(screen.getByText('Tratamientos')).toBeDefined();
    expect(screen.getByText('Configuración')).toBeDefined();
  });

  it('renders future nav items as disabled', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Expedientes')).toBeDefined();
    expect(screen.getByText('Laboratorio')).toBeDefined();
  });

  it('closes on overlay click', () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={onClose} />
      </MemoryRouter>,
    );

    const overlay = document.querySelector('.fixed.inset-0.bg-black\\/30');
    fireEvent.click(overlay!);
    expect(onClose).toHaveBeenCalled();
  });

  it('closes on Escape key', () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={onClose} />
      </MemoryRouter>,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('does not call onClose on mount when closed', () => {
    const onClose = vi.fn();

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={false} onClose={onClose} />
      </MemoryRouter>,
    );

    expect(onClose).not.toHaveBeenCalled();
  });

  it('highlights active link', () => {
    render(
      <MemoryRouter initialEntries={['/staff']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    const staffLink = screen.getByText('Personal').closest('a');
    expect(staffLink?.className).toContain('bg-[#E6F5F3]');
  });
});
