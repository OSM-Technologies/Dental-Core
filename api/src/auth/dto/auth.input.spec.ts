import { validate } from 'class-validator';
import { LoginInput, RefreshInput } from './auth.input';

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

  it('accepts empty refresh token (only @IsString, no @IsNotEmpty)', async () => {
    const input = new RefreshInput();
    input.refreshToken = '';

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });
});
