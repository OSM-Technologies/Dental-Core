import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AuthModule } from '../auth/auth.module';
import { AppLogger } from '../shared/logger.service';
import { ClinicalRecordsService } from './clinical-records.service';
import { ClinicalRecordsResolver } from './clinical-records.resolver';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [ClinicalRecordsService, ClinicalRecordsResolver, AppLogger],
  exports: [ClinicalRecordsService],
})
export class ClinicalRecordsModule {}
