import { registerAs } from '@nestjs/config';
import type { ClinicConfig } from './config.type';

export default registerAs(
  'clinic',
  (): ClinicConfig => ({
    defaultTimezone: 'America/Mexico_City',
    defaultName: 'DentalCore Clinic',
  }),
);
