import { validate } from 'class-validator';
import {
  AdjustmentInput,
  CreateItemInput,
  InventoryFilterInput,
  MovementFilterInput,
  StockMovementInput,
} from './inventory.input';

const validationOptions = {
  whitelist: true,
  forbidNonWhitelisted: true,
};

describe('Inventory input validation', () => {
  it('accepts inventory filters with the global whitelist options', async () => {
    const input = new InventoryFilterInput();
    input.search = 'resina';
    input.categoryId = '550e8400-e29b-41d4-a716-446655440000';
    input.itemType = 'MATERIAL';
    input.lowStock = true;
    input.locationId = '550e8400-e29b-41d4-a716-446655440001';

    const errors = await validate(input, validationOptions);

    expect(errors).toHaveLength(0);
  });

  it('accepts movement filters with the global whitelist options', async () => {
    const input = new MovementFilterInput();
    input.inventoryItemId = '550e8400-e29b-41d4-a716-446655440000';
    input.movementType = 'STOCK_IN';
    input.startDate = new Date('2026-07-01T00:00:00.000Z');
    input.endDate = new Date('2026-07-31T23:59:59.000Z');
    input.performedById = '550e8400-e29b-41d4-a716-446655440001';
    input.locationId = '550e8400-e29b-41d4-a716-446655440002';

    const errors = await validate(input, validationOptions);

    expect(errors).toHaveLength(0);
  });

  it('rejects unknown inventory filter properties', async () => {
    const input = new InventoryFilterInput() as Record<string, unknown>;
    input.unexpected = 'value';

    const errors = await validate(input as InventoryFilterInput, validationOptions);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('unexpected');
  });

  it('validates required item identifiers as UUIDs', async () => {
    const input = new CreateItemInput();
    input.code = 'RES-001';
    input.name = 'Resina';
    input.categoryId = 'not-a-uuid';

    const errors = await validate(input);

    expect(errors.some((error) => error.property === 'categoryId')).toBe(true);
  });

  it('keeps stock movements positive but allows signed adjustments', async () => {
    const stockInput = new StockMovementInput();
    stockInput.inventoryItemId = '550e8400-e29b-41d4-a716-446655440000';
    stockInput.quantity = -1;

    const adjustmentInput = new AdjustmentInput();
    adjustmentInput.inventoryItemId = '550e8400-e29b-41d4-a716-446655440000';
    adjustmentInput.quantity = -1;
    adjustmentInput.reason = 'Corrección de inventario';

    const stockErrors = await validate(stockInput);
    const adjustmentErrors = await validate(adjustmentInput);

    expect(stockErrors.some((error) => error.property === 'quantity')).toBe(
      true,
    );
    expect(adjustmentErrors).toHaveLength(0);
  });
});
