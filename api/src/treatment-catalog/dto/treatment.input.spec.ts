import { validate } from 'class-validator';
import { CreateTreatmentInput, UpdateTreatmentInput } from './treatment.input';

describe('CreateTreatmentInput validation', () => {
  it('passes with valid data', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with name shorter than 2 characters', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'A';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'name')).toBe(true);
  });

  it('fails with description shorter than 5 characters', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Bad';
    input.price = 200;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'description')).toBe(true);
  });

  it('fails with negative price', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = -50;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'price')).toBe(true);
  });

  it('fails with zero price', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = 0;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'price')).toBe(true);
  });

  it('fails with zero estimated duration', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = 0;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'estimatedDuration')).toBe(true);
  });

  it('fails with negative estimated duration', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = -10;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'estimatedDuration')).toBe(true);
  });

  it('fails with empty name', async () => {
    const input = new CreateTreatmentInput();
    input.name = '';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = 60;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'name')).toBe(true);
  });

  it('fails with float duration (not integer)', async () => {
    const input = new CreateTreatmentInput();
    input.name = 'Whitening';
    input.description = 'Teeth whitening treatment';
    input.price = 200;
    input.estimatedDuration = 45.5 as unknown as number;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'estimatedDuration')).toBe(true);
  });
});

describe('UpdateTreatmentInput validation', () => {
  it('passes with all fields empty (all optional)', async () => {
    const input = new UpdateTreatmentInput();

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('passes with partial update', async () => {
    const input = new UpdateTreatmentInput();
    input.price = 300;

    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it('fails with negative price in update', async () => {
    const input = new UpdateTreatmentInput();
    input.price = -10;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'price')).toBe(true);
  });

  it('fails with name shorter than 2 in update', async () => {
    const input = new UpdateTreatmentInput();
    input.name = 'X';

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'name')).toBe(true);
  });

  it('fails with zero duration in update', async () => {
    const input = new UpdateTreatmentInput();
    input.estimatedDuration = 0;

    const errors = await validate(input);
    expect(errors.some((e) => e.property === 'estimatedDuration')).toBe(true);
  });
});
