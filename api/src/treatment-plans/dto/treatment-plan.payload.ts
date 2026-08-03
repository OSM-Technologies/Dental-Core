import {
  Field,
  ObjectType,
  registerEnumType,
  ID,
  Int,
  Float,
} from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';

export enum TreatmentPlanStatus {
  PROPOSED = 'PROPOSED',
  APPROVED = 'APPROVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}
registerEnumType(TreatmentPlanStatus, { name: 'TreatmentPlanStatus' });

export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  TRANSFER = 'TRANSFER',
  OTHER = 'OTHER',
}
registerEnumType(PaymentMethod, { name: 'PaymentMethod' });

@ObjectType()
export class TreatmentPlanPaymentPayload {
  @Field(() => ID) id: string;
  @Field() treatmentPlanId: string;
  @Field(() => Float) amount: number;
  @Field(() => PaymentMethod) method: PaymentMethod;
  @Field() paidAt: Date;
  @Field() createdById: string;
  @Field() createdAt: Date;
}

@ObjectType()
export class TreatmentPlanItemPayload {
  @Field(() => ID) id: string;
  @Field() treatmentPlanId: string;
  @Field() treatmentId: string;
  @Field() treatmentName: string;
  @Field({ nullable: true }) diagnosisId?: string;
  @Field(() => Int, { nullable: true }) toothNumber?: number;
  @Field(() => Int) quantity: number;
  @Field(() => Float) unitPrice: number;
  @Field(() => Float) subtotal: number;
  @Field(() => Int) estimatedDurationMinutes: number;
  @Field(() => Int) plannedSessions: number;
  @Field(() => Int) completedSessions: number;
  @Field(() => GraphQLJSON) treatmentSnapshot: any;
  @Field({ nullable: true }) notes?: string;
  @Field(() => Int) displayOrder: number;
  @Field() createdById: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
}

@ObjectType()
export class TreatmentPlanSessionPayload {
  @Field(() => ID) id: string;
  @Field() treatmentPlanId: string;
  @Field({ nullable: true }) treatmentPlanItemId?: string;
  @Field({ nullable: true }) appointmentId?: string;
  @Field(() => Int) sessionNumber: number;
  @Field({ nullable: true }) scheduledAt?: Date;
  @Field({ nullable: true }) completedAt?: Date;
  @Field() status: string;
  @Field({ nullable: true }) notes?: string;
  @Field({ nullable: true }) performedById?: string;
}

@ObjectType()
export class TreatmentPlanPayload {
  @Field(() => ID) id: string;
  @Field() patientId: string;
  @Field({ nullable: true }) clinicalRecordId?: string;
  @Field() title: string;
  @Field({ nullable: true }) description?: string;
  @Field(() => TreatmentPlanStatus) status: TreatmentPlanStatus;
  @Field(() => Float, { nullable: true }) discountAmount?: number;
  @Field(() => Float) estimatedTotal: number;
  @Field(() => Float) finalTotal: number;
  @Field(() => Float) paidAmount: number;
  @Field(() => Float) balance: number;
  @Field(() => Int) progressPercentage: number;
  @Field(() => Int) totalPlannedSessions: number;
  @Field(() => Int) totalCompletedSessions: number;
  @Field() proposedAt: Date;
  @Field({ nullable: true }) approvedAt?: Date;
  @Field({ nullable: true }) startedAt?: Date;
  @Field({ nullable: true }) completedAt?: Date;
  @Field({ nullable: true }) cancelledAt?: Date;
  @Field({ nullable: true }) cancellationReason?: string;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) approvedById?: string;
  @Field({ nullable: true }) cancelledById?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
  @Field(() => [TreatmentPlanItemPayload]) items: TreatmentPlanItemPayload[];
  @Field(() => [TreatmentPlanSessionPayload])
  sessions: TreatmentPlanSessionPayload[];
}

@ObjectType()
export class TreatmentPlanPagePayload {
  @Field(() => [TreatmentPlanPayload]) items: TreatmentPlanPayload[];
  @Field(() => Int) total: number;
  @Field(() => Int) skip: number;
  @Field(() => Int) take: number;
}
