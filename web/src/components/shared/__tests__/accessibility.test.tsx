import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { axe } from 'jest-axe';
import { MemoryRouter } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormField, FormMessage } from '@/components/ui/form-field';
import { ForbiddenPage } from '@/components/shared/ForbiddenPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ActionDialog } from '@/components/shared/ActionDialog';
import { DatePicker } from '@/components/shared/DatePicker';
import { SearchInput } from '@/components/shared/SearchInput';

describe('accessibility smoke tests', () => {
  it('button has no accessibility violations', async () => {
    const { container } = render(
      <Button type="button">Guardar</Button>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('form field with label and input has no violations', async () => {
    const { container } = render(
      <FormField>
        <Label htmlFor="name">Nombre</Label>
        <Input id="name" value="" onChange={() => undefined} />
      </FormField>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('form field with validation message has no violations', async () => {
    const { container } = render(
      <FormField>
        <Label htmlFor="email">Correo</Label>
        <Input
          id="email"
          value="bad"
          onChange={() => undefined}
          aria-invalid
          aria-describedby="email-error"
        />
        <FormMessage id="email-error">Correo inválido</FormMessage>
      </FormField>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('forbidden page has no accessibility violations', async () => {
    const { container } = render(<ForbiddenPage />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('not found page has no accessibility violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('confirm dialog has no accessibility violations', async () => {
    const { container } = render(
      <ConfirmDialog
        open
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        title="Eliminar registro"
        description="Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('action dialog with a text input has no accessibility violations', async () => {
    const { container } = render(
      <ActionDialog
        open
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        title="Cancelar orden"
        label="Motivo de cancelación"
        confirmLabel="Cancelar orden"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('date picker has no accessibility violations', async () => {
    const { container } = render(
      <DatePicker
        value={null}
        onChange={vi.fn()}
        ariaLabel="Fecha de nacimiento"
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('search input has no accessibility violations', async () => {
    const { container } = render(
      <SearchInput
        value=""
        onChange={vi.fn()}
        aria-label="Buscar pacientes"
        placeholder="Buscar..."
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

