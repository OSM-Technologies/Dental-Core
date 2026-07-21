import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { TreatmentCatalogResolver } from './treatment-catalog.resolver';
import { TreatmentCatalogService } from './treatment-catalog.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [TreatmentCatalogResolver, TreatmentCatalogService],
})
export class TreatmentCatalogModule {}
