import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PatientManagementService } from './patient-management.service';
import {
  CreatePatientInput,
  UpdatePatientInput,
  PatientFilterInput,
} from './dto/patient.input';
import { PatientPayload, PatientPagePayload } from './dto/patient.payload';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Resolver()
@UseGuards(JwtAuthGuard)
export class PatientManagementResolver {
  constructor(private readonly service: PatientManagementService) {}

  @Query(() => PatientPagePayload)
  patients(
    @Args('filter', { nullable: true }) filter?: PatientFilterInput,
    @Args('skip', { type: () => Int, nullable: true }) skip?: number,
    @Args('take', { type: () => Int, nullable: true }) take?: number,
  ): Promise<PatientPagePayload> {
    return this.service.findAll(filter, skip, take);
  }

  @Query(() => PatientPayload)
  patientById(@Args('id') id: string): Promise<PatientPayload> {
    return this.service.findOne(id);
  }

  @Mutation(() => PatientPayload)
  createPatient(
    @Args('input') input: CreatePatientInput,
  ): Promise<PatientPayload> {
    return this.service.create(input);
  }

  @Mutation(() => PatientPayload)
  updatePatient(
    @Args('id') id: string,
    @Args('input') input: UpdatePatientInput,
  ): Promise<PatientPayload> {
    return this.service.update(id, input);
  }

  @Mutation(() => PatientPayload)
  deactivatePatient(@Args('id') id: string): Promise<PatientPayload> {
    return this.service.deactivate(id);
  }

  @Mutation(() => PatientPayload)
  reactivatePatient(@Args('id') id: string): Promise<PatientPayload> {
    return this.service.reactivate(id);
  }
}
