import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import {
  ChangeMyPasswordInput,
  LoginInput,
  RefreshInput,
} from './dto/auth.input';
import { AuthPayload, LogoutResponse, UserPayload } from './dto/auth.payload';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from './decorators/current-user.decorator';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthPayload)
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  login(@Args('input') input: LoginInput): Promise<AuthPayload> {
    return this.authService.login(input);
  }

  @Mutation(() => AuthPayload)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  refresh(@Args('input') input: RefreshInput): Promise<AuthPayload> {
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
  me(@CurrentUser() user: JwtPayload): Promise<UserPayload> {
    return this.authService.getCurrentUser(user.sub);
  }

  @Mutation(() => Boolean)
  @UseGuards(JwtAuthGuard)
  changeMyPassword(
    @Args('input') input: ChangeMyPasswordInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<boolean> {
    return this.authService.changeMyPassword(user.sub, input.newPassword);
  }
}
