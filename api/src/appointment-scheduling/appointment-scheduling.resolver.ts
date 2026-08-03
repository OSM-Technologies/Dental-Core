import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AppointmentSchedulingService } from './appointment-scheduling.service';
import {
  CreateAppointmentInput,
  UpdateAppointmentInput,
  RescheduleAppointmentInput,
  CancelAppointmentInput,
  AppointmentFilterInput,
} from './dto/appointment.input';
import {
  AppointmentProfessional,
  AppointmentPayload,
  AvailabilitySlot,
} from './dto/appointment.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/decorators/current-user.decorator';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermissions } from '../auth/decorators/required-permissions.decorator';
import { requireClinicId } from '../shared/utils/clinic-context.util';

@Resolver()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AppointmentSchedulingResolver {
  constructor(private readonly service: AppointmentSchedulingService) {}

  @Query(() => [AppointmentPayload])
  @RequirePermissions('appointment.read')
  appointments(
    @CurrentUser() user: JwtPayload,
    @Args('filter', { nullable: true }) filter?: AppointmentFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<AppointmentPayload[]> {
    return this.service.findAll(requireClinicId(user), filter, skip, take);
  }

  @Query(() => AppointmentPayload)
  @RequirePermissions('appointment.read')
  appointmentById(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<AppointmentPayload> {
    return this.service.findOne(id, requireClinicId(user));
  }

  @Query(() => [AppointmentProfessional])
  @RequirePermissions('appointment.availability.read')
  appointmentProfessionals(
    @CurrentUser() user: JwtPayload,
  ): Promise<AppointmentProfessional[]> {
    return this.service.findProfessionals(requireClinicId(user));
  }

  @Query(() => [AvailabilitySlot])
  @RequirePermissions('appointment.availability.read')
  professionalAvailability(
    @CurrentUser() user: JwtPayload,
    @Args('staffId') staffId: string,
    @Args('date') date: string,
  ): Promise<AvailabilitySlot[]> {
    return this.service.getAvailability(staffId, date, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.create')
  createAppointment(
    @Args('input') input: CreateAppointmentInput,
    @CurrentUser() user: JwtPayload,
  ): Promise<AppointmentPayload> {
    return this.service.create(input, user.sub, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.update')
  updateAppointment(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
    @Args('input') input: UpdateAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.update(id, input, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.reschedule')
  rescheduleAppointment(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
    @Args('input') input: RescheduleAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.reschedule(id, input, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.confirm')
  confirmAppointment(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<AppointmentPayload> {
    return this.service.confirm(id, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.complete')
  completeAppointment(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<AppointmentPayload> {
    return this.service.complete(id, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.cancel')
  cancelAppointment(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
    @Args('input', { nullable: true }) input?: CancelAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.cancel(id, input, user.sub, requireClinicId(user));
  }

  @Mutation(() => AppointmentPayload)
  @RequirePermissions('appointment.no_show')
  markAppointmentNoShow(
    @CurrentUser() user: JwtPayload,
    @Args('id') id: string,
  ): Promise<AppointmentPayload> {
    return this.service.markNoShow(id, requireClinicId(user));
  }
}
