import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { DatabaseModule } from '../infrastructure/database/database.module';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';
import { AuthorizationService } from './authorization.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';

@Module({
  imports: [DatabaseModule, JwtModule.register({})],
  providers: [AuthResolver, AuthService, AuthorizationService, JwtAuthGuard, PermissionsGuard],
  exports: [AuthService, AuthorizationService, JwtAuthGuard, PermissionsGuard, JwtModule],
})
export class AuthModule {}
