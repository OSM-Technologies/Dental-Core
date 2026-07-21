import { Module } from '@nestjs/common';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { TreatmentCatalogResolver } from './treatment-catalog.resolver';
import { TreatmentCatalogService } from './treatment-catalog.service';

@Module({
  imports: [DatabaseModule],
  providers: [TreatmentCatalogResolver, TreatmentCatalogService],
  exports: [TreatmentCatalogService],
})
export class TreatmentCatalogModule {}
