import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { StaffResolver } from './staff.resolver';
import { StaffService } from './staff.service';

@Module({
  imports: [DatabaseModule],
  providers: [StaffResolver, StaffService],
  exports: [StaffService],
})
export class StaffModule {}
