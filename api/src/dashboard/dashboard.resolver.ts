import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardFilterInput } from './dto/dashboard.input';
import { DashboardSummary } from './dto/dashboard.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class DashboardResolver {
  constructor(private readonly service: DashboardService) {}

  @Query(() => DashboardSummary)
  dashboardSummary(
    @Args('input') input: DashboardFilterInput,
  ): Promise<DashboardSummary> {
    return this.service.getSummary(input);
  }
}
