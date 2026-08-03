import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import depthLimit from 'graphql-depth-limit';
import type { Request, Response } from 'express';
import { GqlThrottlerGuard } from './auth/guards/gql-throttler.guard';

import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './infrastructure/database/database.module';
import { AuthModule } from './auth/auth.module';
import { ClinicSettingsModule } from './clinic-settings/clinic-settings.module';
import { StaffModule } from './staff/staff.module';
import { TreatmentCatalogModule } from './treatment-catalog/treatment-catalog.module';
import { PatientManagementModule } from './patient-management/patient-management.module';
import { AppointmentSchedulingModule } from './appointment-scheduling/appointment-scheduling.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { ClinicalRecordsModule } from './clinical-records/clinical-records.module';
import { TreatmentPlansModule } from './treatment-plans/treatment-plans.module';
import { InventoryModule } from './inventory/inventory.module';
import { LaboratoryOrdersModule } from './laboratory-orders/laboratory-orders.module';
import { PbacModule } from './pbac/pbac.module';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { PatientDetailModule } from './patient-detail/patient-detail.module';
import { HealthController } from './health.controller';

const isProduction = process.env.NODE_ENV === 'production';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    AuthModule,
    ClinicSettingsModule,
    StaffModule,
    TreatmentCatalogModule,
    PatientManagementModule,
    AppointmentSchedulingModule,
    DashboardModule,
    ReportsModule,
    ClinicalRecordsModule,
    TreatmentPlansModule,
    InventoryModule,
    LaboratoryOrdersModule,
    PbacModule,
    AuditLogsModule,
    PatientDetailModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: false,
      introspection: false,
      validationRules: [depthLimit(7)],
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
      formatError: (formattedError) => {
        if (isProduction) {
          const { extensions, ...rest } = formattedError;
          const { stacktrace, ...safeExtensions } = (extensions ?? {}) as Record<string, unknown>;
          return {
            ...rest,
            extensions: {
              code: (safeExtensions.code as string) ?? 'INTERNAL_SERVER_ERROR',
            },
          };
        }
        return formattedError;
      },
    }),
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: GqlThrottlerGuard,
    },
  ],
})
export class AppModule {}
