import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { ClinicSettingsResolver } from './clinic-settings.resolver';
import { ClinicSettingsService } from './clinic-settings.service';

@Module({
  imports: [DatabaseModule, JwtModule.register({})],
  providers: [ClinicSettingsResolver, ClinicSettingsService],
  exports: [ClinicSettingsService],
})
export class ClinicSettingsModule {}
