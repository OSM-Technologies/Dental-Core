import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EmptyState } from '../EmptyState';

describe('EmptyState', () => {
  it('renders message', () => {
    render(<EmptyState message="No patients found" />);
    expect(screen.getByText('No patients found')).toBeDefined();
  });

  it('renders icon when provided', () => {
    render(
      <EmptyState
        message="Empty"
        icon={<span data-testid="custom-icon">Icon</span>}
      />,
    );
    expect(screen.getByTestId('custom-icon')).toBeDefined();
  });

  it('renders action button when provided', () => {
    render(
      <EmptyState
        message="Empty"
        action={<button data-testid="action-btn">Add</button>}
      />,
    );
    expect(screen.getByTestId('action-btn')).toBeDefined();
  });

  it('does not render icon when not provided', () => {
    render(<EmptyState message="Empty" />);
    const cardContent = document.querySelector('[data-slot="card-content"]');
    const iconElements = cardContent?.querySelectorAll('[data-testid]');
    expect(iconElements?.length).toBe(0);
  });

  it('does not render action when not provided', () => {
    render(<EmptyState message="Empty" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders Card wrapper', () => {
    render(<EmptyState message="Test" />);
    expect(document.querySelector('[data-slot="card"]')).toBeDefined();
    expect(document.querySelector('[data-slot="card-content"]')).toBeDefined();
  });
});
