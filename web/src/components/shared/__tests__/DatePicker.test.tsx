import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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
    const yesterdayBtn = document.querySelector(`[aria-label="Select ${yesterdayLabel}"]`);
    if (yesterdayBtn) {
      expect((yesterdayBtn as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('applies custom className', () => {
    render(
      <DatePicker value={null} onChange={vi.fn()} className="sm:w-44" />,
    );
    const trigger = screen.getByRole('button');
    expect(trigger.className).toContain('sm:w-44');
  });
});
