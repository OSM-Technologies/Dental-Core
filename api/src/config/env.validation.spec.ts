import 'reflect-metadata';
import { validate } from './env.validation';

const validConfig = {
  NODE_ENV: 'development',
  PORT: 3000,
  POSTGRES_HOST: 'localhost',
  POSTGRES_PORT: 5432,
  POSTGRES_USERNAME: 'postgres',
  POSTGRES_PASSWORD: 'postgres',
  POSTGRES_DATABASE: 'dental-core',
  JWT_ACCESS_SECRET: 'access-secret',
  JWT_REFRESH_SECRET: 'refresh-secret',
  JWT_ACCESS_EXPIRES: '15m',
  JWT_REFRESH_EXPIRES: '7d',
};

describe('env validation', () => {
  it('accepts distinct JWT access and refresh secrets', () => {
    expect(validate(validConfig)).toMatchObject({
      JWT_ACCESS_SECRET: 'access-secret',
      JWT_REFRESH_SECRET: 'refresh-secret',
    });
  });

  it('rejects equal JWT access and refresh secrets', () => {
    expect(() =>
      validate({
        ...validConfig,
        JWT_ACCESS_SECRET: 'same-secret',
        JWT_REFRESH_SECRET: 'same-secret',
      }),
    ).toThrow('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  });
});
