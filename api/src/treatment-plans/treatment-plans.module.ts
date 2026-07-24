import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AuthModule } from '../auth/auth.module';
import { TreatmentPlansService } from './treatment-plans.service';
import { TreatmentPlansResolver } from './treatment-plans.resolver';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [TreatmentPlansService, TreatmentPlansResolver],
  exports: [TreatmentPlansService],
})
export class TreatmentPlansModule {}
