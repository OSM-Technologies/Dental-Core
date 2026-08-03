import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PatientManagementModule } from '../patient-management/patient-management.module';
import { ClinicalRecordsModule } from '../clinical-records/clinical-records.module';
import { AppointmentSchedulingModule } from '../appointment-scheduling/appointment-scheduling.module';
import { TreatmentPlansModule } from '../treatment-plans/treatment-plans.module';
import { LaboratoryOrdersModule } from '../laboratory-orders/laboratory-orders.module';
import { PatientDetailService } from './patient-detail.service';
import { PatientDetailResolver } from './patient-detail.resolver';

@Module({
  imports: [
    AuthModule,
    PatientManagementModule,
    ClinicalRecordsModule,
    AppointmentSchedulingModule,
    TreatmentPlansModule,
    LaboratoryOrdersModule,
  ],
  providers: [PatientDetailService, PatientDetailResolver],
})
export class PatientDetailModule {}
