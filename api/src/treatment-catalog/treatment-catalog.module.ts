import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { TreatmentCatalogResolver } from './treatment-catalog.resolver';
import { TreatmentCatalogService } from './treatment-catalog.service';

@Module({
  imports: [DatabaseModule, JwtModule.register({})],
  providers: [TreatmentCatalogResolver, TreatmentCatalogService],
  exports: [TreatmentCatalogService],
})
export class TreatmentCatalogModule {}
