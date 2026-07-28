import { ObjectType, Field, ID, Int } from '@nestjs/graphql';

@ObjectType()
export class AppointmentPayload {
  @Field(() => ID) id: string;
  @Field(() => ID) patientId: string;
  @Field(() => ID) staffId: string;
  @Field(() => ID, { nullable: true }) treatmentId?: string;
  @Field() startAt: Date;
  @Field() endAt: Date;
  @Field(() => Int) durationMinutes: number;
  @Field() status: string;
  @Field({ nullable: true }) reason?: string;
  @Field({ nullable: true }) notes?: string;
  @Field({ nullable: true }) cancellationReason?: string;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
  @Field({ nullable: true }) cancelledAt?: Date;
  @Field({ nullable: true }) completedAt?: Date;
  @Field() patientName: string;
  @Field() staffName: string;
  @Field({ nullable: true }) treatmentName?: string;
}

@ObjectType()
export class AvailabilitySlot {
  @Field() startAt: string;
  @Field() endAt: string;
}

@ObjectType()
export class AppointmentProfessional {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) specialty?: string;
}
