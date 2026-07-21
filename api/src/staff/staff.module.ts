import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { StaffResolver } from './staff.resolver';
import { StaffService } from './staff.service';

@Module({
  imports: [DatabaseModule, JwtModule.register({})],
  providers: [StaffResolver, StaffService],
  exports: [StaffService],
})
export class StaffModule {}
