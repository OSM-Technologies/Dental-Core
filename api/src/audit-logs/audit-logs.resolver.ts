import { UseGuards } from '@nestjs/common';
import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { AuditLogsService } from './audit-logs.service';
import { AuditLogFilterInput } from './dto/audit-log.input';
import { AuditLogPagePayload, AuditLogPayload } from './dto/audit-log.payload';

const AUDIT_LOG_READ = 'audit_log.read';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AuditLogsResolver {
  constructor(private readonly service: AuditLogsService) {}

  @Query(() => AuditLogPagePayload)
  @RequirePermissions(AUDIT_LOG_READ)
  auditLogs(
    @Args('filter', { nullable: true }) filter?: AuditLogFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<AuditLogPagePayload> {
    return this.service.listAuditLogs(filter, skip, take);
  }

  @Query(() => AuditLogPayload)
  @RequirePermissions(AUDIT_LOG_READ)
  auditLogById(@Args('id') id: string): Promise<AuditLogPayload> {
    return this.service.findAuditLogById(id);
  }
}
