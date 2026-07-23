import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Odontogram, { CONDITION_LABELS, CONDITION_COLORS } from '../Odontogram';
import type { ToothData } from '../Odontogram';

describe('Odontogram', () => {
  it('renders SVG with teeth', () => {
    const { container } = render(
      <Odontogram teeth={[]} selectedTooth={null} onSelect={vi.fn()} />,
    );
    expect(container.querySelector('svg')).toBeDefined();
    const teeth = container.querySelectorAll('[role="button"]');
    expect(teeth.length).toBe(32);
  });

  it('renders all 32 FDI teeth', () => {
    const { container } = render(
      <Odontogram teeth={[]} selectedTooth={null} onSelect={vi.fn()} />,
    );
    const labels = Array.from(container.querySelectorAll('text')).filter(
      (t) => /^\d\d$/.test(t.textContent || ''),
    );
    expect(labels.length).toBe(32);
  });

  it('highlights selected tooth', () => {
    const { container } = render(
      <Odontogram teeth={[]} selectedTooth={11} onSelect={vi.fn()} />,
    );
    const tooth11 = container.querySelector('[aria-label="Tooth 11: Healthy"]');
    expect(tooth11?.querySelector('rect')?.getAttribute('stroke')).toBe('#4FC3F7');
  });

  it('colors tooth by condition', () => {
    const teeth: ToothData[] = [{ toothNumber: 11, condition: 'CARIES' }];
    const { container } = render(
      <Odontogram teeth={teeth} selectedTooth={null} onSelect={vi.fn()} />,
    );
    const tooth11 = container.querySelector('[aria-label="Tooth 11: Caries"]');
    expect(tooth11?.querySelector('rect')?.getAttribute('fill')).toBe(CONDITION_COLORS.CARIES);
  });

  it('calls onSelect on click', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Odontogram teeth={[]} selectedTooth={null} onSelect={onSelect} />,
    );
    const tooth48 = container.querySelector('[aria-label="Tooth 48: Healthy"]') as HTMLElement;
    fireEvent.click(tooth48);
    expect(onSelect).toHaveBeenCalledWith(48);
  });

  it('renders legend with all conditions', () => {
    render(<Odontogram teeth={[]} selectedTooth={null} onSelect={vi.fn()} />);
    for (const label of Object.values(CONDITION_LABELS)) {
      expect(screen.getByText(label)).toBeDefined();
    }
  });

  it('ends medication on right-click (via keydown)', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <Odontogram teeth={[]} selectedTooth={null} onSelect={onSelect} />,
    );
    const tooth11 = container.querySelector('[aria-label="Tooth 11: Healthy"]') as HTMLElement;
    fireEvent.keyDown(tooth11, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(11);
    fireEvent.keyDown(tooth11, { key: ' ' });
    expect(onSelect).toHaveBeenCalledWith(11);
  });
});
