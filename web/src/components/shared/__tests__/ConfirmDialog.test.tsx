import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('ConfirmDialog', () => {
  it('waits for confirmation before closing and prevents duplicate execution', async () => {
    const user = userEvent.setup();
    const pending = deferred<void>();
    const onConfirm = vi.fn(() => pending.promise);
    const onClose = vi.fn();

    render(
      <ConfirmDialog
        open
        title="Desactivar clínica"
        description="Esta acción restringe el acceso."
        confirmLabel="Desactivar"
        onClose={onClose}
        onConfirm={onConfirm}
        variant="destructive"
      />,
    );

    const confirm = screen.getByRole('button', { name: 'Desactivar' });
    await user.dblClick(confirm);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(confirm).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();

    pending.resolve();

    expect(await screen.findByRole('button', { name: 'Desactivar' })).toBeEnabled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the dialog open and shows a safe error when confirmation fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <ConfirmDialog
        open
        title="Quitar permiso"
        confirmLabel="Quitar"
        errorMessage="No se pudo quitar el permiso."
        onClose={onClose}
        onConfirm={vi.fn().mockRejectedValue(new Error('internal GraphQL detail'))}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Quitar' }));

    expect(await screen.findByText('No se pudo quitar el permiso.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();
  });
});
