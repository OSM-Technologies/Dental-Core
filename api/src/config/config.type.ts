import { Environment } from './env.validation';

export type AppConfig = {
  port: number;
  nodeEnv: Environment;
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

export type AllConfig = {
  app: AppConfig;
  database: DatabaseConfig;
};
