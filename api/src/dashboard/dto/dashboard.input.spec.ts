import { validate } from 'class-validator';
import { DashboardFilterInput } from './dashboard.input';

describe('DashboardFilterInput validation', () => {
  it('passes with required fields', async () => {
    const input = new DashboardFilterInput();
    input.startDate = '2026-08-01T00:00:00Z';
    input.endDate = '2026-08-31T23:59:59Z';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with optional professionalId', async () => {
    const input = new DashboardFilterInput();
    input.startDate = '2026-08-01T00:00:00Z';
    input.endDate = '2026-08-31T23:59:59Z';
    input.professionalId = '550e8400-e29b-41d4-a716-446655440000';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails without startDate', async () => {
    const input = new DashboardFilterInput();
    input.endDate = '2026-08-31T23:59:59Z';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('startDate');
  });

  it('fails without endDate', async () => {
    const input = new DashboardFilterInput();
    input.startDate = '2026-08-01T00:00:00Z';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('endDate');
  });

  it('fails with invalid startDate format', async () => {
    const input = new DashboardFilterInput();
    input.startDate = 'not-a-date';
    input.endDate = '2026-08-31T23:59:59Z';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'startDate')).toBe(true);
  });

  it('fails with invalid endDate format', async () => {
    const input = new DashboardFilterInput();
    input.startDate = '2026-08-01T00:00:00Z';
    input.endDate = 'invalid';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'endDate')).toBe(true);
  });

  it('fails with invalid UUID for professionalId', async () => {
    const input: Record<string, unknown> = new DashboardFilterInput() as Record<
      string,
      unknown
    >;
    input.startDate = '2026-08-01T00:00:00Z';
    input.endDate = '2026-08-31T23:59:59Z';
    input.professionalId = 'not-a-uuid';

    const errors = await validate(input as DashboardFilterInput);
    expect(errors.some((e) => e.property === 'professionalId')).toBe(true);
  });
});
