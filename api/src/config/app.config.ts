import { registerAs } from '@nestjs/config';

import { Environment } from './env.validation';
import type { AppConfig } from './config.type';

export default registerAs(
  'app',
  (): AppConfig => {
    const nodeEnv = process.env.NODE_ENV as Environment;
    const corsOrigin = process.env.CORS_ORIGIN;
    if (nodeEnv === Environment.Production && !corsOrigin) {
      throw new Error(
        'CORS_ORIGIN is required in production (see .env.example)',
      );
    }
    return {
      port: +process.env.PORT!,
      nodeEnv,
      corsOrigin: corsOrigin || 'http://localhost:5173',
    };
  },
);
