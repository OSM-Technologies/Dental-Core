import {
  CreateTreatmentPlanInput,
  AddTreatmentPlanItemInput,
  CancelTreatmentPlanInput,
} from './treatment-plan.input';

describe('CreateTreatmentPlanInput', () => {
  it('accepts required fields', () => {
    const i = Object.assign(new CreateTreatmentPlanInput(), {
      patientId: 'p1',
      title: 'Ortho Plan',
    });
    expect(i.patientId).toBe('p1');
    expect(i.title).toBe('Ortho Plan');
  });
});

describe('AddTreatmentPlanItemInput', () => {
  it('accepts required and optional fields', () => {
    const i = Object.assign(new AddTreatmentPlanItemInput(), {
      treatmentPlanId: 'tp1',
      treatmentId: 't1',
      quantity: 2,
      unitPrice: 100,
      plannedSessions: 5,
      toothNumber: 11,
    });
    expect(i.treatmentPlanId).toBe('tp1');
    expect(i.quantity).toBe(2);
    expect(i.toothNumber).toBe(11);
  });
});

describe('CancelTreatmentPlanInput', () => {
  it('accepts reason', () => {
    const i = Object.assign(new CancelTreatmentPlanInput(), {
      reason: 'Patient declined',
    });
    expect(i.reason).toBe('Patient declined');
  });
});
