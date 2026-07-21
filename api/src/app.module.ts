import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import type { Request } from 'express';

import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { AuthModule } from './auth/auth.module';
import { ClinicSettingsModule } from './clinic-settings/clinic-settings.module';
import { StaffModule } from './staff/staff.module';
import { TreatmentCatalogModule } from './treatment-catalog/treatment-catalog.module';
import { PatientManagementModule } from './patient-management/patient-management.module';
import { AppointmentSchedulingModule } from './appointment-scheduling/appointment-scheduling.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule, DatabaseModule, AuthModule,
    ClinicSettingsModule, StaffModule, TreatmentCatalogModule,
    PatientManagementModule, AppointmentSchedulingModule,
<<<<<<< HEAD
=======
    DashboardModule,
>>>>>>> feature/dashboard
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
