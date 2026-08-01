import { registerAs } from '@nestjs/config';
import type { SecurityConfig } from './config.type';

export default registerAs(
  'security',
  (): SecurityConfig => ({
    maxLoginAttempts: parseInt(process.env.SECURITY_MAX_LOGIN_ATTEMPTS ?? '5', 10),
    lockoutDurationMinutes: parseInt(process.env.SECURITY_LOCKOUT_MINUTES ?? '15', 10),
  }),
);
