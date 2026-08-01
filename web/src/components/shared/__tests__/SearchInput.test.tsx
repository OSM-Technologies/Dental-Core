import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchInput } from '../SearchInput';

describe('SearchInput', () => {
  it('renders with default placeholder', () => {
    render(<SearchInput value="" onChange={vi.fn()} />);
    expect(screen.getByPlaceholderText('Buscar...')).toBeDefined();
  });

  it('renders with custom placeholder', () => {
    render(
      <SearchInput
        value=""
        onChange={vi.fn()}
        placeholder="Search patients..."
      />,
    );
    expect(screen.getByPlaceholderText('Search patients...')).toBeDefined();
  });

  it('renders with given value', () => {
    render(<SearchInput value="John" onChange={vi.fn()} />);
    const input = screen.getByRole('searchbox');
    expect(input).toBeDefined();
    expect((input as HTMLInputElement).value).toBe('John');
  });

  it('calls onChange when user types', async () => {
    const onChange = vi.fn();
    render(<SearchInput value="" onChange={onChange} />);

    const input = screen.getByRole('searchbox');
    await userEvent.type(input, 'a');
    expect(onChange).toHaveBeenCalled();
  });

  it('renders input with type search', () => {
    render(<SearchInput value="" onChange={vi.fn()} />);
    const input = screen.getByRole('searchbox');
    expect(input).toBeDefined();
    expect((input as HTMLInputElement).type).toBe('search');
  });

  it('renders search icon', () => {
    render(<SearchInput value="" onChange={vi.fn()} />);
    const container = document.querySelector('[class*="relative"]');
    expect(container?.querySelector('svg')).toBeDefined();
  });

  it('applies containerClassName', () => {
    render(
      <SearchInput
        value=""
        onChange={vi.fn()}
        containerClassName="w-64"
      />,
    );
    const container = document.querySelector('[class*="relative"]');
    expect(container?.className).toContain('w-64');
  });
});
