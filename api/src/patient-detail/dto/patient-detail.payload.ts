import { Field, ObjectType } from '@nestjs/graphql';
import { PatientPayload } from '../../patient-management/dto/patient.payload';
import { PatientClinicalSummaryPayload, ClinicalRecordPayload } from '../../clinical-records/dto/clinical-record.payload';
import { AppointmentPayload } from '../../appointment-scheduling/dto/appointment.payload';
import { TreatmentPlanPayload } from '../../treatment-plans/dto/treatment-plan.payload';
import { LaboratoryOrderPayload } from '../../laboratory-orders/dto/laboratory-order.payload';

@ObjectType()
export class PatientDetailPayload {
  @Field(() => PatientPayload)
  patient: PatientPayload;

  @Field(() => PatientClinicalSummaryPayload, { nullable: true })
  summary?: PatientClinicalSummaryPayload | null;

  @Field(() => ClinicalRecordPayload, { nullable: true })
  record?: ClinicalRecordPayload | null;

  @Field(() => [AppointmentPayload])
  appointments: AppointmentPayload[];

  @Field(() => [TreatmentPlanPayload])
  plans: TreatmentPlanPayload[];

  @Field(() => [LaboratoryOrderPayload])
  labOrders: LaboratoryOrderPayload[];
}
