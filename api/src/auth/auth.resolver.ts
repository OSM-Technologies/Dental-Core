import { Resolver, Mutation, Args, Query, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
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
import {
  clearRefreshTokenCookie,
  parseRefreshTokenCookie,
  setRefreshTokenCookie,
} from './cookies.util';
import { ConfigService } from '../config/config.service';

interface GqlContext {
  req: Request;
  res: Response;
}

@Resolver()
export class AuthResolver {
  private readonly refreshCookieMaxAgeMs: number;
  private readonly refreshCookieSecure: boolean;

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    const jwt = this.configService.get('jwt');
    this.refreshCookieMaxAgeMs = this.parseDuration(jwt.refreshExpires);
    this.refreshCookieSecure = this.configService.get('app').nodeEnv === 'production';
  }

  @Mutation(() => AuthPayload)
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  async login(
    @Args('input') input: LoginInput,
    @Context() ctx: GqlContext,
  ): Promise<AuthPayload> {
    const payload = await this.authService.login(input);
    setRefreshTokenCookie(ctx.res, payload.refreshToken, {
      maxAgeMs: this.refreshCookieMaxAgeMs,
      secure: this.refreshCookieSecure,
    });
    return payload;
  }

  @Mutation(() => AuthPayload)
  @Throttle({ default: { ttl: 60_000, limit: 300 } })
  async refresh(
    @Args('input') input: RefreshInput,
    @Context() ctx: GqlContext,
  ): Promise<AuthPayload> {
    const cookieToken = parseRefreshTokenCookie(ctx.req.headers?.cookie);
    const payload = await this.authService.refresh({
      refreshToken: cookieToken ?? input.refreshToken,
    });
    setRefreshTokenCookie(ctx.res, payload.refreshToken, {
      maxAgeMs: this.refreshCookieMaxAgeMs,
      secure: this.refreshCookieSecure,
    });
    return payload;
  }

  @Mutation(() => LogoutResponse)
  @UseGuards(JwtAuthGuard)
  async logout(
    @CurrentUser() user: JwtPayload,
    @Context() ctx: GqlContext,
  ): Promise<LogoutResponse> {
    await this.authService.logout(user.sub);
    clearRefreshTokenCookie(ctx.res);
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
    return this.authService.changeMyPassword(
      user.sub,
      input.currentPassword,
      input.newPassword,
    );
  }

  private parseDuration(duration: string): number {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) return 7 * 24 * 60 * 60 * 1000;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return value * (multipliers[unit] || multipliers.d);
  }
}
