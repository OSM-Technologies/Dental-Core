import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AppointmentSchedulingResolver } from './appointment-scheduling.resolver';
import { AppointmentSchedulingService } from './appointment-scheduling.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [AppointmentSchedulingResolver, AppointmentSchedulingService],
  exports: [AppointmentSchedulingService],
})
export class AppointmentSchedulingModule {}
