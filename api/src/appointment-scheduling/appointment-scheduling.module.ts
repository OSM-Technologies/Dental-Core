import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AppointmentSchedulingResolver } from './appointment-scheduling.resolver';
import { AppointmentSchedulingService } from './appointment-scheduling.service';

@Module({
  imports: [DatabaseModule],
  providers: [AppointmentSchedulingResolver, AppointmentSchedulingService],
  exports: [AppointmentSchedulingService],
})
export class AppointmentSchedulingModule {}
