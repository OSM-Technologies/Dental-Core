import { ObjectType, Field, Int, Float } from '@nestjs/graphql';

@ObjectType()
export class DentistOccupancy {
  @Field() staffId: string;
  @Field() staffName: string;
  @Field(() => Float) occupancyPercent: number;
  @Field(() => Int) occupiedMinutes: number;
  @Field(() => Int) availableMinutes: number;
}

@ObjectType()
export class TreatmentUsage {
  @Field() treatmentId: string;
  @Field() treatmentName: string;
  @Field(() => Int) count: number;
  @Field(() => Float) revenue: number;
}

@ObjectType()
export class UpcomingAppointment {
  @Field() id: string;
  @Field() patientId: string;
  @Field() patientName: string;
  @Field() staffName: string;
  @Field({ nullable: true }) treatmentName?: string;
  @Field() startAt: Date;
  @Field() endAt: Date;
  @Field() status: string;
}

@ObjectType()
export class DashboardSummary {
  @Field(() => Int) totalPatients: number;
  @Field(() => Int) newPatients: number;
  @Field(() => Int) todayAppointments: number;
  @Field(() => Int) upcomingAppointmentsCount: number;
  @Field(() => Int) completedAppointments: number;
  @Field(() => Int) cancelledAppointments: number;
  @Field(() => Float) estimatedRevenue: number;
  @Field(() => Float) confirmedRevenue: number;
  @Field(() => [DentistOccupancy]) dentistOccupancy: DentistOccupancy[];
  @Field(() => [TreatmentUsage]) mostUsedTreatments: TreatmentUsage[];
  @Field(() => [UpcomingAppointment])
  upcomingAppointments: UpcomingAppointment[];
}
