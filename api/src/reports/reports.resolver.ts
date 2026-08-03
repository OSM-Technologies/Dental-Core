import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ReportFilterInput } from './dto/report.input';
import {
  AppointmentsReport,
  InventoryReport,
  LaboratoryReport,
  PatientsReport,
} from './dto/report.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ReportsResolver {
  constructor(private readonly service: ReportsService) {}

  @Query(() => AppointmentsReport)
  @RequirePermissions('report.read')
  appointmentsReport(
    @CurrentUser() user: JwtPayload,
    @Args('input') input: ReportFilterInput,
  ): Promise<AppointmentsReport> {
    return this.service.appointmentsReport(input, requireClinicId(user));
  }

  @Query(() => PatientsReport)
  @RequirePermissions('report.read')
  patientsReport(
    @CurrentUser() user: JwtPayload,
    @Args('input') input: ReportFilterInput,
  ): Promise<PatientsReport> {
    return this.service.patientsReport(input, requireClinicId(user));
  }

  @Query(() => InventoryReport)
  @RequirePermissions('report.read')
  inventoryReport(
    @CurrentUser() user: JwtPayload,
    @Args('input') input: ReportFilterInput,
  ): Promise<InventoryReport> {
    return this.service.inventoryReport(input, requireClinicId(user));
  }

  @Query(() => LaboratoryReport)
  @RequirePermissions('report.read')
  laboratoryReport(
    @CurrentUser() user: JwtPayload,
    @Args('input') input: ReportFilterInput,
  ): Promise<LaboratoryReport> {
    return this.service.laboratoryReport(input, requireClinicId(user));
  }
}
