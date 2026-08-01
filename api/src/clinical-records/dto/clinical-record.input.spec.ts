import {
  CreateClinicalRecordInput,
  AllergyInput,
  MedicationInput,
  UpdateToothInput,
  MedicalHistoryInput,
  CreateClinicalNoteInput,
  AmendClinicalNoteInput,
} from './clinical-record.input';

describe('CreateClinicalRecordInput', () => {
  it('accepts required fields', () => {
    const i = Object.assign(new CreateClinicalRecordInput(), {
      patientId: 'p1',
      bloodType: 'A+',
    });
    expect(i.patientId).toBe('p1');
    expect(i.bloodType).toBe('A+');
  });

  it('defaults optional fields to undefined', () => {
    const i = new CreateClinicalRecordInput();
    expect(i.generalNotes).toBeUndefined();
  });
});

describe('MedicalHistoryInput', () => {
  it('accepts required fields', () => {
    const i = Object.assign(new MedicalHistoryInput(), {
      clinicalRecordId: 'cr1',
      condition: 'Diabetes',
    });
    expect(i.condition).toBe('Diabetes');
  });
});

describe('AllergyInput', () => {
  it('accepts all fields', () => {
    const i = Object.assign(new AllergyInput(), {
      clinicalRecordId: 'cr1',
      allergen: 'Penicillin',
      severity: 'SEVERE',
    });
    expect(i.allergen).toBe('Penicillin');
    expect(i.severity).toBe('SEVERE');
  });
});

describe('MedicationInput', () => {
  it('accepts all fields', () => {
    const i = Object.assign(new MedicationInput(), {
      clinicalRecordId: 'cr1',
      name: 'Amoxicillin',
      dosage: '500mg',
    });
    expect(i.name).toBe('Amoxicillin');
    expect(i.dosage).toBe('500mg');
  });
});

describe('UpdateToothInput', () => {
  it('accepts required fields', () => {
    const i = Object.assign(new UpdateToothInput(), {
      toothNumber: 11,
      condition: 'CARIES',
    });
    expect(i.toothNumber).toBe(11);
    expect(i.condition).toBe('CARIES');
  });
});

describe('CreateClinicalNoteInput', () => {
  it('accepts SOAP fields', () => {
    const i = Object.assign(new CreateClinicalNoteInput(), {
      clinicalRecordId: 'cr1',
      subjective: 'Pain',
      objective: 'Swelling',
    });
    expect(i.subjective).toBe('Pain');
    expect(i.objective).toBe('Swelling');
  });
});

describe('AmendClinicalNoteInput', () => {
  it('requires reason', () => {
    const i = Object.assign(new AmendClinicalNoteInput(), { reason: 'Typo' });
    expect(i.reason).toBe('Typo');
  });
});
