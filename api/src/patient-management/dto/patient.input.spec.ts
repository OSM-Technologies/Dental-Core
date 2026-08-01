import { validate } from 'class-validator';
import {
  CreatePatientInput,
  UpdatePatientInput,
  PatientFilterInput,
} from './patient.input';

describe('CreatePatientInput validation', () => {
  it('passes with required fields', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with local phone numbers without international prefix', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.phone = '5551234567';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '5598765432';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with all optional fields', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.email = 'elena@test.com';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.gender = 'Female';
    input.address = 'Calle 123';
    input.allergies = 'Penicillin';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';
    input.emergencyContactRelationship = 'Spouse';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails without required firstName', async () => {
    const input = new CreatePatientInput();
    input.lastName = 'Rodriguez';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('firstName');
  });

  it('fails without required phone', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('phone');
  });

  it('fails with invalid email', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.email = 'not-an-email';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  it('fails with invalid date of birth', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.phone = '+525551234567';
    input.dateOfBirth = 'not-a-date';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'dateOfBirth')).toBe(true);
  });

  it('fails with invalid gender', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.gender = 'Invalid';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'gender')).toBe(true);
  });

  it('fails on firstName exceeding max length', async () => {
    const input = new CreatePatientInput();
    input.firstName = 'A'.repeat(101);
    input.lastName = 'Rodriguez';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'firstName')).toBe(true);
  });
});

describe('UpdatePatientInput validation', () => {
  it('passes with empty input (all optional)', async () => {
    const input = new UpdatePatientInput();
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with single field update', async () => {
    const input = new UpdatePatientInput();
    input.firstName = 'Elena Maria';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with all fields', async () => {
    const input = new UpdatePatientInput();
    input.firstName = 'Elena';
    input.lastName = 'Rodriguez';
    input.email = 'elena@test.com';
    input.phone = '+525551234567';
    input.dateOfBirth = '1990-05-15';
    input.gender = 'Female';
    input.address = 'Calle 123';
    input.allergies = 'Penicillin';
    input.emergencyContactName = 'Carlos';
    input.emergencyContactPhone = '+525559876543';
    input.emergencyContactRelationship = 'Spouse';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with invalid email in update', async () => {
    const input = new UpdatePatientInput();
    input.email = 'bad-email';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  it('fails with invalid gender', async () => {
    const input: Record<string, unknown> = new UpdatePatientInput() as Record<
      string,
      unknown
    >;
    input.gender = 'INVALID';

    const errors = await validate(input as UpdatePatientInput);
    expect(errors.some((e) => e.property === 'gender')).toBe(true);
  });
});

describe('PatientFilterInput validation', () => {
  it('passes with empty filter', async () => {
    const input = new PatientFilterInput();
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with search string', async () => {
    const input = new PatientFilterInput();
    input.search = 'Elena';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with isActive filter', async () => {
    const input = new PatientFilterInput();
    input.isActive = true;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with both filters', async () => {
    const input = new PatientFilterInput();
    input.search = 'Elena';
    input.isActive = false;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});
