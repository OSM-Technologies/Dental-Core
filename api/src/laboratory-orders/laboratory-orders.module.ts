import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { LaboratoryOrdersResolver } from './laboratory-orders.resolver';
import { LaboratoryOrdersService } from './laboratory-orders.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [LaboratoryOrdersService, LaboratoryOrdersResolver],
  exports: [LaboratoryOrdersService],
})
export class LaboratoryOrdersModule {}
