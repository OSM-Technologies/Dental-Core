import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { ClinicSettingsResolver } from './clinic-settings.resolver';
import { ClinicSettingsService } from './clinic-settings.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [ClinicSettingsResolver, ClinicSettingsService],
})
export class ClinicSettingsModule {}
