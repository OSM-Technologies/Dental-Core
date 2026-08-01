import { validate } from 'class-validator';
import { CreateStaffInput, UpdateStaffInput, StaffStatus } from './staff.input';

describe('CreateStaffInput validation', () => {
  it('passes with required fields', async () => {
    const input = new CreateStaffInput();
    input.userId = 'user-1';
    input.role = 'DENTIST';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with optional specialty', async () => {
    const input = new CreateStaffInput();
    input.userId = 'user-1';
    input.role = 'DENTIST';
    input.specialty = 'ORTHODONTIST';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('accepts empty userId (@IsString without @IsNotEmpty)', async () => {
    const input = new CreateStaffInput();
    input.userId = '';
    input.role = 'DENTIST';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('accepts empty role (@IsString without @IsNotEmpty)', async () => {
    const input = new CreateStaffInput();
    input.userId = 'user-1';
    input.role = '';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});

describe('UpdateStaffInput validation', () => {
  it('passes with all fields optional and empty', async () => {
    const input = new UpdateStaffInput();

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with valid status', async () => {
    const input = new UpdateStaffInput();
    input.status = StaffStatus.ACTIVE;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with invalid status', async () => {
    const input: Record<string, unknown> = new UpdateStaffInput() as Record<
      string,
      unknown
    >;
    input.status = 'INVALID_STATUS';

    const errors = await validate(input as UpdateStaffInput);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
  });

  it('passes with role and specialty', async () => {
    const input = new UpdateStaffInput();
    input.role = 'HYGIENIST';
    input.specialty = 'PERIODONTICS';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});
