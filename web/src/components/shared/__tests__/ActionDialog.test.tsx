import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionDialog } from '@/components/shared/ActionDialog';

describe('ActionDialog', () => {
  it('submits the value once and closes only after the mutation resolves', async () => {
    const user = userEvent.setup();
    let resolve!: () => void;
    const pending = new Promise<void>((done) => {
      resolve = done;
    });
    const onSubmit = vi.fn(() => pending);
    const onClose = vi.fn();

    render(
      <ActionDialog
        open
        title="Cancelar orden"
        label="Motivo"
        confirmLabel="Cancelar orden"
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText('Motivo'), 'Paciente cancela');
    const submit = screen.getByRole('button', { name: 'Cancelar orden' });
    await user.dblClick(submit);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('Paciente cancela');
    expect(submit).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();

    resolve();

    expect(await screen.findByRole('button', { name: 'Cancelar orden' })).toBeEnabled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('preserves the value and reports failure without closing', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ActionDialog
        open
        title="Enviar orden"
        label="Fecha de envío"
        defaultValue="2026-07-28"
        type="date"
        errorMessage="No se pudo enviar la orden."
        onClose={onClose}
        onSubmit={vi.fn().mockRejectedValue(new Error('internal detail'))}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('No se pudo enviar la orden.')).toBeVisible();
    expect(screen.getByLabelText('Fecha de envío')).toHaveTextContent(/28 jul/i);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('allows an empty optional value', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ActionDialog
        open
        title="Entregar orden"
        label="Costo final"
        required={false}
        type="number"
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(onSubmit).toHaveBeenCalledWith('');
  });

  it('renders an empty date picker without NaN when the value is blank', () => {
    render(
      <ActionDialog
        open
        title="Enviar orden"
        label="Fecha de envío"
        defaultValue=""
        type="date"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const trigger = screen.getByLabelText('Fecha de envío');
    expect(trigger).toHaveTextContent('Seleccionar fecha');
    expect(trigger.textContent).not.toContain('NaN');
    expect(trigger.textContent).not.toContain('Invalid');
  });

  it('renders an invalid date string as an empty picker (no NaN)', () => {
    render(
      <ActionDialog
        open
        title="Enviar orden"
        label="Fecha de envío"
        defaultValue="not-a-date"
        type="date"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const trigger = screen.getByLabelText('Fecha de envío');
    expect(trigger.textContent).not.toContain('NaN');
    expect(trigger.textContent).not.toContain('Invalid');
  });
});
