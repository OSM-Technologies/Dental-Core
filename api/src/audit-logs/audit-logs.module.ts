import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AuditLogsResolver } from './audit-logs.resolver';
import { AuditLogsService } from './audit-logs.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [AuditLogsResolver, AuditLogsService],
})
export class AuditLogsModule {}
