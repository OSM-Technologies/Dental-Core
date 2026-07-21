import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { PatientManagementResolver } from './patient-management.resolver';
import { PatientManagementService } from './patient-management.service';

@Module({
  imports: [DatabaseModule],
  providers: [PatientManagementResolver, PatientManagementService],
  exports: [PatientManagementService],
})
export class PatientManagementModule {}
