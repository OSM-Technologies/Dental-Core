import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { PatientManagementResolver } from './patient-management.resolver';
import { PatientManagementService } from './patient-management.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [PatientManagementResolver, PatientManagementService],
  exports: [PatientManagementService],
})
export class PatientManagementModule {}
