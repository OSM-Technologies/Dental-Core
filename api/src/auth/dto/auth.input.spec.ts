import { validate } from 'class-validator';
import { ChangeMyPasswordInput, LoginInput, RefreshInput } from './auth.input';

describe('LoginInput validation', () => {
  it('passes with valid email and password', async () => {
    const input = new LoginInput();
    input.email = 'dentist@dentalcore.com';
    input.password = 'Password123!';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with invalid email', async () => {
    const input = new LoginInput();
    input.email = 'not-an-email';
    input.password = 'Password123!';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('email');
  });

  it('fails with empty email', async () => {
    const input = new LoginInput();
    input.email = '';
    input.password = 'Password123!';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'email')).toBe(true);
  });

  it('fails with password shorter than 8 characters', async () => {
    const input = new LoginInput();
    input.email = 'dentist@dentalcore.com';
    input.password = 'Short1';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('password');
  });

  it('fails with empty password', async () => {
    const input = new LoginInput();
    input.email = 'dentist@dentalcore.com';
    input.password = '';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'password')).toBe(true);
  });
});

describe('RefreshInput validation', () => {
  it('passes with non-empty refresh token', async () => {
    const input = new RefreshInput();
    input.refreshToken = 'some-refresh-token';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('rejects empty refresh token (@IsNotEmpty)', async () => {
    const input = new RefreshInput();
    input.refreshToken = '';

    const errors = await validate(input);
    expect(errors).toHaveLength(1);
  });
});

describe('ChangeMyPasswordInput validation', () => {
  function buildInput(): ChangeMyPasswordInput {
    const input = new ChangeMyPasswordInput();
    input.currentPassword = 'Current123!';
    input.newPassword = 'NewPass123!';
    return input;
  }

  it('passes with valid current and new passwords', async () => {
    const errors = await validate(buildInput());
    expect(errors).toHaveLength(0);
  });

  it('fails when current password is missing', async () => {
    const input = buildInput();
    input.currentPassword = '';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'currentPassword')).toBe(true);
  });

  it('fails when current password is shorter than 8 characters', async () => {
    const input = buildInput();
    input.currentPassword = 'Short1';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'currentPassword')).toBe(true);
  });

  it('fails when new password has no letter or number', async () => {
    const input = buildInput();
    input.newPassword = '!!!!!!!!';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'newPassword')).toBe(true);
  });
});
