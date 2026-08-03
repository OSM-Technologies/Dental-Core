import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class ReportCountEntry {
  @Field() label: string;
  @Field(() => Int) count: number;
}

@ObjectType()
export class AppointmentsReport {
  @Field(() => Int) total: number;
  @Field(() => [ReportCountEntry]) byStatus: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) byProfessional: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) byTreatment: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) dailySeries: ReportCountEntry[];
}

@ObjectType()
export class PatientsReport {
  @Field(() => Int) total: number;
  @Field(() => Int) newInPeriod: number;
  @Field(() => Int) active: number;
  @Field(() => Int) inactive: number;
  @Field(() => [ReportCountEntry]) byGender: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) monthlyNew: ReportCountEntry[];
}

@ObjectType()
export class InventoryReport {
  @Field(() => Int) totalItems: number;
  @Field(() => Int) lowStock: number;
  @Field(() => Int) outOfStock: number;
  @Field(() => Int) expiringSoon: number;
  @Field(() => Int) expired: number;
  @Field(() => Float) totalMovements: number;
  @Field(() => [ReportCountEntry]) byMovementType: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) topConsumption: ReportCountEntry[];
}

@ObjectType()
export class LaboratoryReport {
  @Field(() => Int) total: number;
  @Field(() => [ReportCountEntry]) byStatus: ReportCountEntry[];
  @Field(() => [ReportCountEntry]) byLaboratory: ReportCountEntry[];
}
