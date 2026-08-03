import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotFoundPage } from '../NotFoundPage';

describe('NotFoundPage', () => {
  it('renders the 404 heading and descriptive text', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('404')).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeDefined();
    expect(
      screen.getByText('La página que buscas no existe o fue movida.'),
    ).toBeDefined();
  });

  it('links back to the dashboard', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Volver al panel' });
    expect(link).toHaveAttribute('href', '/dashboard');
  });
});
