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
  AppointmentPayload,
  AvailabilitySlot,
} from './dto/appointment.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Resolver()
@UseGuards(JwtAuthGuard)
export class AppointmentSchedulingResolver {
  constructor(private readonly service: AppointmentSchedulingService) {}

  @Query(() => [AppointmentPayload])
  appointments(
    @Args('filter', { nullable: true }) filter?: AppointmentFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<AppointmentPayload[]> {
    return this.service.findAll(filter, skip, take);
  }

  @Query(() => AppointmentPayload)
  appointmentById(@Args('id') id: string): Promise<AppointmentPayload> {
    return this.service.findOne(id);
  }

  @Query(() => [AvailabilitySlot])
  professionalAvailability(
    @Args('staffId') staffId: string,
    @Args('date') date: string,
  ): Promise<AvailabilitySlot[]> {
    return this.service.getAvailability(staffId, date);
  }

  @Mutation(() => AppointmentPayload)
  createAppointment(
    @Args('input') input: CreateAppointmentInput,
    @CurrentUser() user: any,
  ): Promise<AppointmentPayload> {
    return this.service.create(input, user.id);
  }

  @Mutation(() => AppointmentPayload)
  updateAppointment(
    @Args('id') id: string,
    @Args('input') input: UpdateAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => AppointmentPayload)
  rescheduleAppointment(
    @Args('id') id: string,
    @Args('input') input: RescheduleAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.reschedule(id, input);
  }

  @Mutation(() => AppointmentPayload)
  confirmAppointment(@Args('id') id: string): Promise<AppointmentPayload> {
    return this.service.confirm(id);
  }

  @Mutation(() => AppointmentPayload)
  completeAppointment(@Args('id') id: string): Promise<AppointmentPayload> {
    return this.service.complete(id);
  }

  @Mutation(() => AppointmentPayload)
  cancelAppointment(
    @Args('id') id: string,
    @Args('input', { nullable: true }) input?: CancelAppointmentInput,
  ): Promise<AppointmentPayload> {
    return this.service.cancel(id, input);
  }

  @Mutation(() => AppointmentPayload)
  markAppointmentNoShow(@Args('id') id: string): Promise<AppointmentPayload> {
    return this.service.markNoShow(id);
  }
}
