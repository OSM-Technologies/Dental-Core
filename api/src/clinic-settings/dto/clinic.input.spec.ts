import { validate } from 'class-validator';
import {
  UpdateClinicInput,
  UpdateHoursInput,
  AppPreferencesInput,
  AddStaffInput,
} from './clinic.input';

describe('UpdateClinicInput validation', () => {
  it('passes with all fields optional and empty', async () => {
    const input = new UpdateClinicInput();
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with valid update data', async () => {
    const input = new UpdateClinicInput();
    input.name = 'New Clinic Name';
    input.phone = '555-1234';
    input.email = 'test@clinic.com';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with invalid email', async () => {
    const input = new UpdateClinicInput();
    input.email = 'not-an-email';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });
});

describe('UpdateHoursInput validation', () => {
  it('passes with valid hours', async () => {
    const input = new UpdateHoursInput();
    input.dayOfWeek = 1;
    input.openTime = '08:00';
    input.closeTime = '18:00';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with dayOfWeek > 6', async () => {
    const input = new UpdateHoursInput();
    input.dayOfWeek = 7;
    input.openTime = '08:00';
    input.closeTime = '18:00';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'dayOfWeek')).toBe(true);
  });

  it('fails with dayOfWeek < 0', async () => {
    const input = new UpdateHoursInput();
    input.dayOfWeek = -1;
    input.openTime = '08:00';
    input.closeTime = '18:00';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'dayOfWeek')).toBe(true);
  });

  it('passes with isClosed flag', async () => {
    const input = new UpdateHoursInput();
    input.dayOfWeek = 0;
    input.openTime = '00:00';
    input.closeTime = '00:00';
    input.isClosed = true;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});

describe('AppPreferencesInput validation', () => {
  it('passes with all fields optional', async () => {
    const input = new AppPreferencesInput();
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with toggled preferences', async () => {
    const input = new AppPreferencesInput();
    input.smsEnabled = true;
    input.autoSyncEnabled = false;
    input.theme = 'dark';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});

describe('AddStaffInput validation', () => {
  it('passes with required fields', async () => {
    const input = new AddStaffInput();
    input.userId = 'user-1';
    input.role = 'DENTIST';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('accepts empty userId (@IsString without @IsNotEmpty)', async () => {
    const input = new AddStaffInput();
    input.userId = '';
    input.role = 'DENTIST';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('accepts empty role (@IsString without @IsNotEmpty)', async () => {
    const input = new AddStaffInput();
    input.userId = 'user-1';
    input.role = '';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});
