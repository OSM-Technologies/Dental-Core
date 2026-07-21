import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginInput, RefreshInput } from './dto/auth.input';
import {
  AuthPayload,
  LogoutResponse,
  UserPayload,
} from './dto/auth.payload';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from './decorators/current-user.decorator';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthPayload)
  async login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.authService.login(input);
  }

  @Mutation(() => AuthPayload)
  async refresh(@Args('input') input: RefreshInput): Promise<AuthPayload> {
    return this.authService.refresh(input);
  }

  @Mutation(() => LogoutResponse)
  @UseGuards(JwtAuthGuard)
  async logout(@CurrentUser() user: JwtPayload): Promise<LogoutResponse> {
    await this.authService.logout(user.sub);
    return { success: true };
  }

  @Query(() => UserPayload)
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: JwtPayload): UserPayload {
    return {
      id: user.sub,
      email: user.email,
      firstName: '',
      lastName: '',
      roles: user.roles,
      permissions: user.permissions,
    };
  }
}
