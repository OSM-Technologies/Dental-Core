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
import { ClinicalRecordsModule } from './clinical-records/clinical-records.module';
import { TreatmentPlansModule } from './treatment-plans/treatment-plans.module';
import { InventoryModule } from './inventory/inventory.module';
import { LaboratoryOrdersModule } from './laboratory-orders/laboratory-orders.module';
import { PbacModule } from './pbac/pbac.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    AuthModule,
    ClinicSettingsModule,
    StaffModule,
    TreatmentCatalogModule,
    PatientManagementModule,
    AppointmentSchedulingModule,
    DashboardModule,
    ClinicalRecordsModule,
    TreatmentPlansModule,
    InventoryModule,
    LaboratoryOrdersModule,
    PbacModule,
    AuditLogsModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: false,
      introspection: false,
      context: ({ req }: { req: Request }) => ({ req }),
    }),
  ],
  controllers: [HealthController],
})
export class AppModule {}
