import {
  CreateClinicalRecordInput,
  AllergyInput,
  MedicationInput,
  UpdateToothInput,
  MedicalHistoryInput,
  CreateClinicalNoteInput,
  AmendClinicalNoteInput,
  UpdateMedicalHistoryInput,
  UpdateMedicationInput,
} from './clinical-record.input';
import { validateSync } from 'class-validator';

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

  it.each([
    [MedicalHistoryInput, 'create'],
    [UpdateMedicalHistoryInput, 'update'],
  ])('accepts Date instances for diagnosedAt on %s', (InputClass) => {
    const input = Object.assign(new InputClass(), {
      clinicalRecordId: '550e8400-e29b-41d4-a716-446655440000',
      condition: 'Diabetes',
      diagnosedAt: new Date('2026-01-15T12:00:00.000Z'),
    });

    const dateError = validateSync(input).find(
      (error) => error.property === 'diagnosedAt',
    );

    expect(dateError).toBeUndefined();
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

  it.each([
    [MedicationInput, 'create'],
    [UpdateMedicationInput, 'update'],
  ])('accepts Date instances for medication dates on %s', (InputClass) => {
    const input = Object.assign(new InputClass(), {
      clinicalRecordId: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Amoxicillin',
      startedAt: new Date('2026-01-15T12:00:00.000Z'),
      endedAt: new Date('2026-01-20T12:00:00.000Z'),
    });

    const dateErrors = validateSync(input).filter((error) =>
      ['startedAt', 'endedAt'].includes(error.property),
    );

    expect(dateErrors).toEqual([]);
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
