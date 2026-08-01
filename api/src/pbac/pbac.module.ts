import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { PbacResolver } from './pbac.resolver';
import { PbacService } from './pbac.service';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [PbacResolver, PbacService],
})
export class PbacModule {}
