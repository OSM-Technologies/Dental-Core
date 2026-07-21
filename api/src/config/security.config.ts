import { registerAs } from '@nestjs/config';
import type { SecurityConfig } from './config.type';

export default registerAs(
  'security',
  (): SecurityConfig => ({
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 15,
  }),
);
