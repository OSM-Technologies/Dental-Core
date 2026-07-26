import {
  Field,
  Float,
  ID,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';

export enum LaboratoryOrderStatus {
  DRAFT = 'DRAFT',
  REQUESTED = 'REQUESTED',
  SENT = 'SENT',
  IN_PROGRESS = 'IN_PROGRESS',
  READY = 'READY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

registerEnumType(LaboratoryOrderStatus, { name: 'LaboratoryOrderStatus' });

@ObjectType()
export class LaboratoryPayload {
  @Field(() => ID) id: string;
  @Field() name: string;
  @Field({ nullable: true }) contactName?: string;
  @Field({ nullable: true }) phone?: string;
  @Field({ nullable: true }) email?: string;
  @Field({ nullable: true }) address?: string;
  @Field(() => [String]) specialties: string[];
  @Field(() => Int, { nullable: true }) estimatedTurnaroundDays?: number;
  @Field({ nullable: true }) notes?: string;
  @Field() isActive: boolean;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) deactivatedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
}

@ObjectType()
export class LaboratoryPagePayload {
  @Field(() => [LaboratoryPayload]) items: LaboratoryPayload[];
  @Field(() => Int) total: number;
  @Field(() => Int) skip: number;
  @Field(() => Int) take: number;
}

@ObjectType()
export class LaboratoryOrderHistoryPayload {
  @Field(() => ID) id: string;
  @Field() orderId: string;
  @Field() action: string;
  @Field(() => LaboratoryOrderStatus, { nullable: true })
  fromStatus?: LaboratoryOrderStatus;
  @Field(() => LaboratoryOrderStatus, { nullable: true })
  toStatus?: LaboratoryOrderStatus;
  @Field({ nullable: true }) notes?: string;
  @Field() changedById: string;
  @Field() createdAt: Date;
}

@ObjectType()
export class LaboratoryOrderPayload {
  @Field(() => ID) id: string;
  @Field() patientId: string;
  @Field() patientName: string;
  @Field() staffId: string;
  @Field() dentistName: string;
  @Field() laboratoryId: string;
  @Field() laboratoryName: string;
  @Field({ nullable: true }) treatmentId?: string;
  @Field({ nullable: true }) treatmentName?: string;
  @Field({ nullable: true }) treatmentPlanId?: string;
  @Field({ nullable: true }) treatmentPlanItemId?: string;
  @Field({ nullable: true }) appointmentId?: string;
  @Field() orderNumber: string;
  @Field() workType: string;
  @Field(() => [Int]) toothNumbers: number[];
  @Field() description: string;
  @Field({ nullable: true }) material?: string;
  @Field({ nullable: true }) shade?: string;
  @Field(() => LaboratoryOrderStatus) status: LaboratoryOrderStatus;
  @Field({ nullable: true }) requestedAt?: Date;
  @Field({ nullable: true }) sentAt?: Date;
  @Field({ nullable: true }) expectedDeliveryAt?: Date;
  @Field({ nullable: true }) readyAt?: Date;
  @Field({ nullable: true }) receivedAt?: Date;
  @Field({ nullable: true }) deliveredAt?: Date;
  @Field({ nullable: true }) cancelledAt?: Date;
  @Field({ nullable: true }) cancellationReason?: string;
  @Field(() => Float, { nullable: true }) estimatedCost?: number;
  @Field(() => Float, { nullable: true }) finalCost?: number;
  @Field({ nullable: true }) clinicalNotes?: string;
  @Field({ nullable: true }) internalNotes?: string;
  @Field() createdById: string;
  @Field({ nullable: true }) updatedById?: string;
  @Field({ nullable: true }) archivedAt?: Date;
  @Field() createdAt: Date;
  @Field() updatedAt: Date;
  @Field() isOverdue: boolean;
  @Field() isDueSoon: boolean;
  @Field() isReadyForPickup: boolean;
  @Field(() => [LaboratoryOrderHistoryPayload])
  history: LaboratoryOrderHistoryPayload[];
}

@ObjectType()
export class LaboratoryOrderPagePayload {
  @Field(() => [LaboratoryOrderPayload]) items: LaboratoryOrderPayload[];
  @Field(() => Int) total: number;
  @Field(() => Int) skip: number;
  @Field(() => Int) take: number;
}

@ObjectType()
export class LaboratoryOrderSummaryPayload {
  @Field(() => Int) total: number;
  @Field(() => Int) overdueCount: number;
  @Field(() => Int) dueSoonCount: number;
  @Field(() => Int) readyForPickupCount: number;
  @Field(() => Int) cancelledCount: number;
}
