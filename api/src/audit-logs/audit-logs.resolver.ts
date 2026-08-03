import { UseGuards } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogFilterInput } from './dto/audit-log.input';
import { AuditLogPagePayload, AuditLogPayload } from './dto/audit-log.payload';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

const AUDIT_LOG_READ = 'audit_log.read';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditLogsResolver {
  constructor(private readonly service: AuditLogsService) {}

  @Query(() => AuditLogPagePayload)
  @RequirePermissions(AUDIT_LOG_READ)
  auditLogs(
    @CurrentUser() user: JwtPayload,
    @Args('filter', { nullable: true }) filter?: AuditLogFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<AuditLogPagePayload> {
    return this.service.listAuditLogs(requireClinicId(user), filter, skip, take);
  }

  @Query(() => AuditLogPayload)
  @RequirePermissions(AUDIT_LOG_READ)
  auditLogById(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<AuditLogPayload> {
    return this.service.findAuditLogById(id, requireClinicId(user));
  }
}
