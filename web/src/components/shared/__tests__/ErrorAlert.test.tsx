import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorAlert } from '../ErrorAlert';

describe('ErrorAlert', () => {
  it('renders error message from message prop', () => {
    render(<ErrorAlert message="Something went wrong" />);
    expect(screen.getByText('Something went wrong')).toBeDefined();
  });

  it('renders error message from Error instance', () => {
    render(<ErrorAlert error={new Error('Network failure')} />);
    expect(screen.getByText('No se pudo completar la operación.')).toBeDefined();
  });

  it('renders error message from string error', () => {
    render(<ErrorAlert error="Server error occurred" />);
    expect(screen.getByText('No se pudo completar la operación.')).toBeDefined();
  });

  it('renders error message from object with message property', () => {
    render(<ErrorAlert error={{ message: 'Validation failed' }} />);
    expect(screen.getByText('No se pudo completar la operación.')).toBeDefined();
  });

  it('renders default message when error is null', () => {
    render(<ErrorAlert error={null} />);
    expect(screen.getByText('Ocurrió un error inesperado.')).toBeDefined();
  });

  it('renders default message when error is undefined', () => {
    render(<ErrorAlert />);
    expect(screen.getByText('Ocurrió un error inesperado.')).toBeDefined();
  });

  it('renders graphQLErrors message', () => {
    render(
      <ErrorAlert
        error={{ graphQLErrors: [{ message: 'GraphQL error' }] }}
      />,
    );
    expect(screen.getByText('No se pudo completar la operación.')).toBeDefined();
  });

  it('renders default title', () => {
    render(<ErrorAlert message="Test" />);
    expect(screen.getByText('Error')).toBeDefined();
  });

  it('renders custom title', () => {
    render(<ErrorAlert message="Test" title="Connection Error" />);
    expect(screen.getByText('Connection Error')).toBeDefined();
  });

  it('renders retry button when onRetry is provided', () => {
    render(<ErrorAlert message="Test" onRetry={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDefined();
  });

  it('calls onRetry when retry button is clicked', async () => {
    const onRetry = vi.fn();
    render(<ErrorAlert message="Test" onRetry={onRetry} />);

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('does not render retry button when onRetry is not provided', () => {
    render(<ErrorAlert message="Test" />);
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  });
});
