import { Environment } from './env.validation';

export type AppConfig = {
  port: number;
  nodeEnv: Environment;
  corsOrigin?: string;
};

export type DatabaseConfig = {
  postgres: PostgresConfig;
};

export type PostgresConfig = {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
};

export type JwtConfig = {
  accessSecret: string;
  refreshSecret: string;
  accessExpires: string;
  refreshExpires: string;
};

export type SecurityConfig = {
  maxLoginAttempts: number;
  lockoutDurationMinutes: number;
};

export type ClinicConfig = {
  defaultTimezone: string;
  defaultName: string;
};

export type AllConfig = {
  app: AppConfig;
  database: DatabaseConfig;
  jwt: JwtConfig;
  security: SecurityConfig;
  clinic: ClinicConfig;
};
