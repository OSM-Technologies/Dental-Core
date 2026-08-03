import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ForbiddenPage } from '../ForbiddenPage';

describe('ForbiddenPage', () => {
  it('renders forbidden message', () => {
    render(<ForbiddenPage />);
    expect(screen.getByText('Acceso restringido')).toBeDefined();
  });

  it('renders explanation text', () => {
    render(<ForbiddenPage />);
    expect(
      screen.getByText(
        'Tu usuario no tiene permisos para abrir esta sección.',
      ),
    ).toBeDefined();
  });

  it('renders with expected heading structure', () => {
    render(<ForbiddenPage />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeDefined();
    expect(heading.textContent).toBe('Acceso restringido');
  });
});
