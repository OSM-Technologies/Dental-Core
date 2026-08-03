import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Calendar } from '@/components/ui/calendar';

describe('Calendar accessibility', () => {
  it('uses roving focus and supports arrow, Home, and Enter keys', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <Calendar
        month={new Date(2026, 6, 1)}
        selected={new Date(2026, 6, 15)}
        onSelect={onSelect}
        locale="en-US"
      />,
    );

    const grid = screen.getByRole('grid');
    const dayButtons = within(grid).getAllByRole('button');
    expect(dayButtons.filter((button) => button.tabIndex === 0)).toHaveLength(1);

    const selectedDay = within(grid).getByRole('button', { name: /July 15th, 2026/i });
    selectedDay.focus();

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toHaveTextContent('16');

    await user.keyboard('{Home}');
    expect(document.activeElement).toHaveTextContent('12');

    await user.keyboard('{End}');
    expect(document.activeElement).toHaveTextContent('18');

    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith(new Date(2026, 6, 18));
  });

  it('localizes navigation controls and month names in Spanish', async () => {
    const user = userEvent.setup();
    render(
      <Calendar
        month={new Date(2026, 6, 1)}
        selected={new Date(2026, 6, 15)}
        locale="es-MX"
      />,
    );

    expect(screen.getByRole('button', { name: /mes anterior/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /mes siguiente/i })).toBeVisible();
    const monthButton = screen.getByRole('button', { name: /^julio$/i });
    expect(monthButton).toBeVisible();
    await user.click(monthButton);
    expect(screen.getByRole('option', { name: 'Julio', selected: true })).toBeDefined();
  });

  it('shows the month options in a scrollable list', async () => {
    const user = userEvent.setup();
    render(<Calendar month={new Date(2026, 6, 1)} locale="es-MX" />);

    await user.click(screen.getByRole('button', { name: /^julio$/i }));

    const listbox = screen.getByRole('listbox', { name: /mes/i });
    expect(listbox).toBeVisible();
    expect(listbox).toHaveClass('max-h-40', 'overflow-y-auto');
  });

  it('disables future days when configured', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    render(<Calendar month={tomorrow} disableFuture locale="en-US" />);

    const futureDay = within(screen.getByRole('grid'))
      .getAllByRole('button')
      .find((button) => button.textContent === String(tomorrow.getDate()));

    expect(futureDay).toBeDisabled();
  });
});
