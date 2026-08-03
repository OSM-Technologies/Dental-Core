import { Injectable, NotFoundException } from '@nestjs/common';
import { PatientManagementService } from '../patient-management/patient-management.service';
import { ClinicalRecordsService } from '../clinical-records/clinical-records.service';
import { AppointmentSchedulingService } from '../appointment-scheduling/appointment-scheduling.service';
import { TreatmentPlansService } from '../treatment-plans/treatment-plans.service';
import { LaboratoryOrdersService } from '../laboratory-orders/laboratory-orders.service';
import { PatientDetailPayload } from './dto/patient-detail.payload';

@Injectable()
export class PatientDetailService {
  constructor(
    private readonly patientService: PatientManagementService,
    private readonly clinicalService: ClinicalRecordsService,
    private readonly appointmentService: AppointmentSchedulingService,
    private readonly plansService: TreatmentPlansService,
    private readonly labOrdersService: LaboratoryOrdersService,
  ) {}

  async getPatientDetail(
    patientId: string,
    clinicId: string,
    canReadCosts = true,
  ): Promise<PatientDetailPayload> {
    const [patient, summary, record, appointments, plans, labOrders] =
      await Promise.all([
        this.patientService.findOne(patientId, clinicId),
        this.clinicalService
          .getPatientSummary(patientId, clinicId)
          .catch(() => null),
        this.clinicalService.findByPatientId(patientId, clinicId),
        this.appointmentService.findAll(clinicId, { patientId }),
        this.plansService.findByPatient(clinicId, patientId),
        this.labOrdersService.listOrdersByPatient(
          patientId,
          clinicId,
          undefined,
          0,
          20,
          canReadCosts,
        ),
      ]);

    if (!patient) throw new NotFoundException('Patient not found');

    return {
      patient,
      summary,
      record,
      appointments,
      plans: plans.items,
      labOrders: labOrders.items,
    };
  }
}
