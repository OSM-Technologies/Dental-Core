import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { requireClinicId } from '../shared/utils/clinic-context.util';
import { DashboardFilterInput } from './dto/dashboard.input';
import { DashboardSummary } from './dto/dashboard.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class DashboardResolver {
  constructor(private readonly service: DashboardService) {}

  @Query(() => DashboardSummary)
  @RequirePermissions('dashboard.read')
  dashboardSummary(
    @Args('input') input: DashboardFilterInput,
    @CurrentUser() user?: JwtPayload,
  ): Promise<DashboardSummary> {
    return this.service
      .getSummary(input, requireClinicId(user))
      .then((summary) => {
        if (!user) return summary;
        if (user?.permissions.includes('dashboard.revenue.read'))
          return summary;
        return {
          ...summary,
          estimatedRevenue: 0,
          confirmedRevenue: 0,
          mostUsedTreatments: summary.mostUsedTreatments.map((treatment) => ({
            ...treatment,
            revenue: 0,
          })),
        };
      });
  }
}
