import { CreateCategoryInput, CreateItemInput, StockMovementInput, AdjustmentInput, ReverseMovementInput, CreateBatchInput } from './inventory.input';

describe('CreateCategoryInput', () => {
  it('accepts name', () => {
    const i = Object.assign(new CreateCategoryInput(), { name: 'Materials' });
    expect(i.name).toBe('Materials');
  });
});

describe('CreateItemInput', () => {
  it('accepts required fields', () => {
    const i = Object.assign(new CreateItemInput(), { code: 'G001', name: 'Gloves', categoryId: 'c1' });
    expect(i.code).toBe('G001');
    expect(i.name).toBe('Gloves');
  });
});

describe('StockMovementInput', () => {
  it('accepts movement data', () => {
    const i = Object.assign(new StockMovementInput(), { inventoryItemId: 'i1', quantity: 10, reason: 'Restock' });
    expect(i.quantity).toBe(10);
    expect(i.reason).toBe('Restock');
  });
});

describe('AdjustmentInput', () => {
  it('accepts adjustment data', () => {
    const i = Object.assign(new AdjustmentInput(), { inventoryItemId: 'i1', quantity: -2, reason: 'Correction' });
    expect(i.quantity).toBe(-2);
  });
});

describe('ReverseMovementInput', () => {
  it('accepts reversal data', () => {
    const i = Object.assign(new ReverseMovementInput(), { movementId: 'm1', reason: 'Error' });
    expect(i.movementId).toBe('m1');
  });
});

describe('CreateBatchInput', () => {
  it('accepts batch data', () => {
    const i = Object.assign(new CreateBatchInput(), { inventoryItemId: 'i1', batchNumber: 'B001', initialQuantity: 50 });
    expect(i.batchNumber).toBe('B001');
  });
});
