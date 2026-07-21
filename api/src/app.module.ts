import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import type { Request } from 'express';

import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { AuthModule } from './auth/auth.module';
import { PatientManagementModule } from './patient-management/patient-management.module';
import { ClinicSettingsModule } from './clinic-settings/clinic-settings.module';
import { StaffModule } from './staff/staff.module';
import { TreatmentCatalogModule } from './treatment-catalog/treatment-catalog.module';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    AuthModule,
    PatientManagementModule,
    ClinicSettingsModule,
    StaffModule,
    TreatmentCatalogModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: false,
      context: ({ req }: { req: Request }) => ({ req }),
    }),
  ],
})
export class AppModule {}
