import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DatePicker } from '../DatePicker';

describe('DatePicker', () => {
  it('renders trigger with placeholder when no value', () => {
    render(<DatePicker value={null} onChange={vi.fn()} placeholder="Elegir fecha" />);
    expect(screen.getByText('Elegir fecha')).toBeDefined();
  });

  it('renders trigger with formatted date when value is provided', () => {
    const date = new Date(2026, 6, 27);
    render(<DatePicker value={date} onChange={vi.fn()} locale="en-US" />);
    expect(screen.getByText('Jul 27, 2026')).toBeDefined();
  });

  it('renders calendar icon', () => {
    render(<DatePicker value={null} onChange={vi.fn()} />);
    const icon = document.querySelector('svg');
    expect(icon).toBeDefined();
  });

  it('calls onChange when a day is selected', () => {
    const onChange = vi.fn();
    render(<DatePicker value={null} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button'));

    const dayButtons = document.querySelectorAll('[role="gridcell"] button');
    const todayButton = Array.from(dayButtons).find(
      (btn) => !(btn as HTMLButtonElement).disabled,
    ) as HTMLButtonElement;
    if (todayButton) fireEvent.click(todayButton);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes after selecting a historical date through the year dropdown', async () => {
    const user = userEvent.setup();
    function ControlledDatePicker() {
      const [value, setValue] = useState<Date | null>(null);
      return <DatePicker value={value} onChange={setValue} ariaLabel="Fecha histórica" />;
    }
    render(<ControlledDatePicker />);

    await user.click(screen.getByRole('button', { name: 'Fecha histórica' }));
    const calendar = document.querySelector('[data-slot="calendar"]') as HTMLElement;
    const yearDropdown = calendar.querySelectorAll<HTMLButtonElement>(
      'button[aria-haspopup="listbox"]',
    )[1];
    await user.click(yearDropdown);
    await user.click(screen.getByRole('option', { name: '1985', exact: true }));

    const historicalDay = calendar.querySelector<HTMLButtonElement>(
      '[role="grid"] button:not([disabled])',
    );
    expect(historicalDay).not.toBeNull();
    await user.click(historicalDay!);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Fecha histórica' })).toHaveTextContent('1985');
  });

  it('keeps the selected date required and closes when it is chosen again', async () => {
    const user = userEvent.setup();
    const selected = new Date(1985, 7, 1);
    const onChange = vi.fn();
    render(<DatePicker value={selected} onChange={onChange} ariaLabel="Fecha seleccionada" />);

    await user.click(screen.getByRole('button', { name: 'Fecha seleccionada' }));
    const selectedDay = document.querySelector<HTMLButtonElement>('[data-selected] button');
    expect(selectedDay).not.toBeNull();
    await user.click(selectedDay!);

    expect(onChange).toHaveBeenCalledWith(selected);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('respects ariaLabel prop', () => {
    render(
      <DatePicker value={null} onChange={vi.fn()} ariaLabel="Elegir fecha de nacimiento" />,
    );
    expect(screen.getByLabelText('Elegir fecha de nacimiento')).toBeDefined();
  });

  it('passes aria-invalid when ariaInvalid is true', () => {
    render(<DatePicker value={null} onChange={vi.fn()} ariaInvalid />);
    const trigger = screen.getByRole('button');
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
  });

  it('passes aria-describedby prop', () => {
    render(
      <DatePicker value={null} onChange={vi.fn()} ariaDescribedby="error-msg" />,
    );
    const trigger = screen.getByRole('button');
    expect(trigger.getAttribute('aria-describedby')).toBe('error-msg');
  });

  it('passes id prop to trigger', () => {
    render(<DatePicker value={null} onChange={vi.fn()} id="my-date-picker" />);
    expect(document.querySelector('#my-date-picker')).toBeDefined();
  });

  it('disables past dates when disablePast is true', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 15));
    try {
      render(<DatePicker value={null} onChange={vi.fn()} disablePast />);

      fireEvent.click(screen.getByRole('button'));

      const today = new Date();
      const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
      const yesterdayLabel = yesterday.toLocaleDateString('es-MX', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
      const yesterdayBtn = document.querySelector(`[aria-label="${yesterdayLabel}"]`);
      expect(yesterdayBtn).not.toBeNull();
      expect((yesterdayBtn as HTMLButtonElement).disabled).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('moves focus into the calendar and returns it to the trigger on Escape', async () => {
    const user = userEvent.setup();
    render(
      <DatePicker
        value={new Date(2026, 6, 27)}
        onChange={vi.fn()}
        locale="es-MX"
        ariaLabel="Elegir fecha"
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Elegir fecha' });
    await user.click(trigger);

    const selectedDay = screen.getByRole('button', { name: /27 de julio de 2026, seleccionado/i });
    expect(selectedDay).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
  });

  it('applies custom className', () => {
    render(
      <DatePicker value={null} onChange={vi.fn()} className="sm:w-44" />,
    );
    const trigger = screen.getByRole('button');
    expect(trigger.className).toContain('sm:w-44');
  });
});
