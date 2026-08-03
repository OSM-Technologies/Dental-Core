import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma/prisma.service';
import { EXPIRING_SOON_DAYS } from './inventory.constants';
import type { InventoryItemType } from '../generated/prisma/enums';
import { CreateCategoryInput, UpdateCategoryInput, CreateItemInput, UpdateItemInput, InventoryFilterInput, StockMovementInput, AdjustmentInput, ReverseMovementInput, CreateBatchInput, MovementFilterInput, LocationInput, UpdateLocationInput } from './dto/inventory.input';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  private async withSerializableTransaction<T>(
    operation: (tx: any) => Promise<T>,
  ): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: 'Serializable',
        });
      } catch (error) {
        if (!this.isWriteConflict(error)) throw error;
        if (attempt === maxAttempts) {
          throw new ConflictException(
            'Inventory was modified concurrently. Please retry',
          );
        }
      }
    }

    throw new ConflictException(
      'Inventory was modified concurrently. Please retry',
    );
  }

  private isWriteConflict(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2034'
    );
  }

  // ═══ Categories ═══
  async listCategories(clinicId: string) { return this.prisma.inventoryCategory.findMany({ where: { isActive: true, clinicId }, orderBy: { name: 'asc' } }); }
  async createCategory(input: CreateCategoryInput, clinicId: string) {
    const n = input.name.trim();
    const ex = await this.prisma.inventoryCategory.findFirst({ where: { name: n, clinicId } });
    if (ex) throw new ConflictException('Category already exists');
    return this.prisma.inventoryCategory.create({ data: { name: n, clinicId, description: input.description?.trim() || undefined } });
  }
  async updateCategory(id: string, input: UpdateCategoryInput, clinicId: string) {
    const cat = await this.prisma.inventoryCategory.findFirst({ where: { id, clinicId } });
    if (!cat) throw new NotFoundException('Category not found');
    const data: any = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.description !== undefined) data.description = input.description?.trim() || null;
    return this.prisma.inventoryCategory.update({ where: { id }, data });
  }
  async deactivateCategory(id: string, clinicId: string) {
    const cat = await this.prisma.inventoryCategory.findFirst({ where: { id, clinicId } });
    if (!cat) throw new NotFoundException('Category not found');
    return this.prisma.inventoryCategory.update({ where: { id }, data: { isActive: false } });
  }

  // ═══ Items ═══
  async listItems(clinicId: string, filter?: InventoryFilterInput, skip = 0, take = 20) {
    const safeTake = Math.min(take, 100);
    const where: any = { isActive: true, clinicId };
    if (filter?.search) where.OR = [{ name: { contains: filter.search, mode: 'insensitive' } }, { code: { contains: filter.search, mode: 'insensitive' } }];
    if (filter?.categoryId) where.categoryId = filter.categoryId;
    if (filter?.itemType) where.itemType = filter.itemType;
    if (filter?.locationId) where.locationId = filter.locationId;
    if (filter?.lowStock) where.currentStock = { lte: Number(this.prisma.inventoryItem.fields?.minimumStock ?? 0) || 0 };
    const [items, total] = await Promise.all([
      this.prisma.inventoryItem.findMany({ where, skip, take: safeTake, orderBy: { name: 'asc' } }),
      this.prisma.inventoryItem.count({ where }),
    ]);
    return { items, total, skip, take };
  }

  async findItemById(id: string, clinicId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    return item;
  }

  async createItem(input: CreateItemInput, userId: string, clinicId: string) {
    const code = input.code.trim().toUpperCase();
    const ex = await this.prisma.inventoryItem.findFirst({ where: { code, clinicId } });
    if (ex) throw new ConflictException(`Code ${code} already exists`);
    const cat = await this.prisma.inventoryCategory.findFirst({ where: { id: input.categoryId, clinicId } });
    if (!cat || !cat.isActive) throw new BadRequestException('Category not found or inactive');
    if (input.minimumStock !== undefined && input.minimumStock < 0) throw new BadRequestException('Minimum stock cannot be negative');
    return this.prisma.inventoryItem.create({
      data: { code, clinicId, name: input.name.trim(), description: input.description?.trim() || undefined, categoryId: input.categoryId, unitOfMeasure: input.unitOfMeasure || 'UNIT', itemType: (input.itemType as InventoryItemType) || 'CONSUMABLE', minimumStock: input.minimumStock || 0, unitCost: input.unitCost || undefined, requiresBatchTracking: input.requiresBatchTracking || false, requiresExpirationTracking: input.requiresExpirationTracking || false, locationId: input.locationId || undefined, createdById: userId, updatedById: userId },
    });
  }

  async updateItem(id: string, input: UpdateItemInput, userId: string, clinicId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    const data: any = { updatedById: userId };
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.description !== undefined) data.description = input.description?.trim() || null;
    if (input.categoryId !== undefined) data.categoryId = input.categoryId;
    if (input.unitOfMeasure !== undefined) data.unitOfMeasure = input.unitOfMeasure;
    if (input.itemType !== undefined) data.itemType = input.itemType;
    if (input.minimumStock !== undefined) { if (input.minimumStock < 0) throw new BadRequestException('Min stock >= 0'); data.minimumStock = input.minimumStock; }
    if (input.unitCost !== undefined) { if (input.unitCost < 0) throw new BadRequestException('Cost >= 0'); data.unitCost = input.unitCost; }
    if (input.requiresBatchTracking !== undefined) data.requiresBatchTracking = input.requiresBatchTracking;
    if (input.requiresExpirationTracking !== undefined) data.requiresExpirationTracking = input.requiresExpirationTracking;
    if (input.code !== undefined) data.code = input.code.trim().toUpperCase();
    if (input.locationId !== undefined) data.locationId = input.locationId || null;
    return this.prisma.inventoryItem.update({ where: { id }, data });
  }

  async deactivateItem(id: string, userId: string, clinicId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    return this.prisma.inventoryItem.update({ where: { id }, data: { isActive: false, deactivatedAt: new Date(), updatedById: userId } });
  }

  async reactivateItem(id: string, userId: string, clinicId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    return this.prisma.inventoryItem.update({ where: { id }, data: { isActive: true, deactivatedAt: null, updatedById: userId } });
  }

  // ═══ Stock Movements ═══
  private async createMovement(itemId: string, type: string, qty: number, userId: string, clinicId: string, extra?: any) {
    return this.withSerializableTransaction(async (tx: any) => {
      const item = await tx.inventoryItem.findFirst({ where: { id: itemId, clinicId } });
      if (!item) throw new NotFoundException('Item not found');
      const prev = Number(item.currentStock);
      let res: number;
      const isOut = ['CONSUMPTION', 'ADJUSTMENT_OUT', 'EXPIRED', 'DAMAGED', 'LOST'].includes(type);
      const isIn = ['INITIAL_STOCK', 'STOCK_IN', 'ADJUSTMENT_IN', 'RETURN'].includes(type);

      if (isOut) {
        if (qty <= 0) throw new BadRequestException('Quantity must be positive');
        if (prev < qty) throw new BadRequestException(`Insufficient stock. Available: ${prev}, requested: ${qty}`);
        res = prev - qty;
      } else if (isIn) {
        if (qty <= 0) throw new BadRequestException('Quantity must be positive');
        res = prev + qty;
      } else {
        throw new BadRequestException(`Unknown movement type: ${type}`);
      }

      if (extra?.batchId) {
        const batch = await tx.inventoryBatch.findUnique({ where: { id: extra.batchId } });
        if (!batch || batch.inventoryItemId !== itemId) throw new BadRequestException('Batch does not belong to this item');
        if (isOut) {
          if (Number(batch.currentQuantity) < qty) throw new BadRequestException(`Batch insufficient. Available: ${batch.currentQuantity}`);
          if (batch.expirationDate && new Date(batch.expirationDate) < new Date()) throw new BadRequestException('Batch is expired');
          await tx.inventoryBatch.update({ where: { id: extra.batchId }, data: { currentQuantity: { decrement: qty } } });
        }
      } else if (isOut && item.requiresBatchTracking) {
        throw new BadRequestException('Batch tracking is required for this item');
      }

      await tx.inventoryItem.update({ where: { id: itemId }, data: { currentStock: res } });

      const movement = await tx.inventoryMovement.create({
        data: { inventoryItemId: itemId, locationId: extra?.locationId || undefined, batchId: extra?.batchId || undefined, movementType: type, quantity: qty, unitCost: extra?.unitCost || undefined, previousStock: prev, resultingStock: res, reason: extra?.reason?.trim() || undefined, referenceType: extra?.referenceType || undefined, referenceId: extra?.referenceId || undefined, appointmentId: extra?.appointmentId || undefined, treatmentPlanId: extra?.treatmentPlanId || undefined, treatmentPlanItemId: extra?.treatmentPlanItemId || undefined, performedById: userId },
      });

      await tx.auditLog.create({
        data: {
          userId,
          clinicId,
          action: 'INVENTORY_MOVEMENT_CREATED',
          resourceType: 'inventoryMovement',
          resourceId: movement.id,
          metadata: {
            movementType: type,
            quantity: qty,
            previousStock: prev,
            resultingStock: res,
            reason: extra?.reason?.trim() || undefined,
          },
        },
      });

      return movement;
    });
  }

  async registerStockIn(input: StockMovementInput, userId: string, clinicId: string) {
    return this.createMovement(input.inventoryItemId, 'STOCK_IN', input.quantity, userId, clinicId, input);
  }
  async registerInitialStock(input: StockMovementInput, userId: string, clinicId: string) {
    return this.createMovement(input.inventoryItemId, 'INITIAL_STOCK', input.quantity, userId, clinicId, input);
  }
  async registerConsumption(input: StockMovementInput, userId: string, clinicId: string) {
    if (input.appointmentId) {
      const appt = await this.prisma.appointment.findFirst({ where: { id: input.appointmentId, clinicId } });
      if (!appt) throw new NotFoundException('Appointment not found');
    }
    return this.createMovement(input.inventoryItemId, 'CONSUMPTION', input.quantity, userId, clinicId, input);
  }
  async registerAdjustment(input: AdjustmentInput, userId: string, clinicId: string) {
    if (!input.reason?.trim()) throw new BadRequestException('Adjustment reason is required');
    const item = await this.prisma.inventoryItem.findFirst({ where: { id: input.inventoryItemId, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    const type = input.quantity > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT';
    return this.createMovement(input.inventoryItemId, type, Math.abs(input.quantity), userId, clinicId, { ...input, reason: input.reason });
  }
  async registerExpired(input: StockMovementInput, userId: string, clinicId: string) {
    return this.createMovement(input.inventoryItemId, 'EXPIRED', input.quantity, userId, clinicId, { ...input, reason: input.reason || 'Expired' });
  }

  async reverseMovement(input: ReverseMovementInput, userId: string, clinicId: string) {
    const reason = input.reason?.trim();
    if (!reason) throw new BadRequestException('Reversal reason is required');

    return this.withSerializableTransaction(async (tx: any) => {
      const movement = await tx.inventoryMovement.findFirst({
        where: { id: input.movementId, inventoryItem: { clinicId } },
      });
      if (!movement) throw new NotFoundException('Movement not found');
      if (movement.reversedAt)
        throw new BadRequestException('Movement already reversed');

      const outboundTypes = [
        'CONSUMPTION',
        'ADJUSTMENT_OUT',
        'EXPIRED',
        'DAMAGED',
        'LOST',
      ];
      const inboundTypes = [
        'INITIAL_STOCK',
        'STOCK_IN',
        'ADJUSTMENT_IN',
        'RETURN',
      ];
      const reversesOutbound = outboundTypes.includes(movement.movementType);
      const reversesInbound = inboundTypes.includes(movement.movementType);
      if (!reversesOutbound && !reversesInbound) {
        throw new BadRequestException(
          `Movement type ${movement.movementType} cannot be reversed`,
        );
      }

      const item = await tx.inventoryItem.findUnique({
        where: { id: movement.inventoryItemId },
      });
      if (!item) throw new NotFoundException('Item not found');

      const previousStock = Number(item.currentStock);
      const quantity = Number(movement.quantity);
      const resultingStock = reversesOutbound
        ? previousStock + quantity
        : previousStock - quantity;
      if (resultingStock < 0) {
        throw new BadRequestException(
          `Insufficient stock to reverse movement. Available: ${previousStock}, required: ${quantity}`,
        );
      }

      const claimed = await tx.inventoryMovement.updateMany({
        where: { id: input.movementId, reversedAt: null },
        data: {
          reversedAt: new Date(),
          reversedById: userId,
          reversalReason: reason,
        },
      });
      if (claimed.count !== 1)
        throw new BadRequestException('Movement already reversed');

      if (reversesOutbound && movement.batchId) {
        await tx.inventoryBatch.update({
          where: { id: movement.batchId },
          data: { currentQuantity: { increment: quantity } },
        });
      }

      await tx.inventoryItem.update({
        where: { id: movement.inventoryItemId },
        data: { currentStock: resultingStock },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryItemId: movement.inventoryItemId,
          locationId: movement.locationId,
          batchId: movement.batchId,
          movementType: reversesOutbound ? 'RETURN' : 'ADJUSTMENT_OUT',
          quantity,
          previousStock,
          resultingStock,
          reason: `Reversal: ${reason}`,
          performedById: userId,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          clinicId,
          action: 'INVENTORY_MOVEMENT_REVERSED',
          resourceType: 'inventoryMovement',
          resourceId: movement.id,
          metadata: {
            movementType: movement.movementType,
            quantity,
            reason,
          },
        },
      });

      return tx.inventoryMovement.findUnique({
        where: { id: input.movementId },
      });
    });
  }

  // ═══ Movements ═══
  async listMovements(clinicId: string, filter?: MovementFilterInput, skip = 0, take = 20) {
    const safeMoveTake = Math.min(take, 100);
    const where: any = { inventoryItem: { clinicId } };
    if (filter?.inventoryItemId) where.inventoryItemId = filter.inventoryItemId;
    if (filter?.movementType) where.movementType = filter.movementType;
    if (filter?.performedById) where.performedById = filter.performedById;
    if (filter?.locationId) where.locationId = filter.locationId;
    if (filter?.startDate || filter?.endDate) {
      where.createdAt = {};
      if (filter.startDate) where.createdAt.gte = filter.startDate;
      if (filter.endDate) where.createdAt.lte = filter.endDate;
    }
    const [items, total] = await Promise.all([
      this.prisma.inventoryMovement.findMany({ where, skip, take: safeMoveTake, orderBy: { createdAt: 'desc' } }),
      this.prisma.inventoryMovement.count({ where }),
    ]);
    return { items, total, skip, take };
  }

  // ═══ Batches ═══
  async createBatch(input: CreateBatchInput, clinicId: string) {
    const item = await this.prisma.inventoryItem.findFirst({ where: { id: input.inventoryItemId, clinicId } });
    if (!item) throw new NotFoundException('Item not found');
    if (input.quantity <= 0) throw new BadRequestException('Quantity must be positive');
    if (input.expirationDate && new Date(input.expirationDate) < new Date()) throw new BadRequestException('Expiration date cannot be in the past');
    return this.prisma.inventoryBatch.create({
      data: { inventoryItemId: input.inventoryItemId, batchNumber: input.batchNumber, initialQuantity: input.quantity, currentQuantity: input.quantity, expirationDate: input.expirationDate || undefined, unitCost: input.unitCost || undefined, receivedAt: new Date(), locationId: input.locationId || undefined },
    });
  }
  async listBatches(itemId: string, clinicId: string) {
    return this.prisma.inventoryBatch.findMany({ where: { inventoryItemId: itemId, inventoryItem: { clinicId } }, orderBy: { expirationDate: { sort: 'asc', nulls: 'last' } } });
  }

  // ═══ Locations ═══
  async createLocation(input: LocationInput, clinicId: string) { return this.prisma.inventoryLocation.create({ data: { clinicId, name: input.name.trim(), description: input.description?.trim() || undefined } }); }
  async listLocations(clinicId: string) {
    return this.prisma.inventoryLocation.findMany({ where: { clinicId, isActive: true }, orderBy: { name: 'asc' } });
  }

  // ═══ Summary ═══
  async getSummary(clinicId: string) {
    const [total, lowStock, outOfStock, expiringSoon, expired] = await Promise.all([
      this.prisma.inventoryItem.count({ where: { isActive: true, clinicId } }),
      this.prisma.inventoryItem.count({ where: { isActive: true, clinicId, currentStock: { gt: 0, lte: Number(this.prisma.inventoryItem.fields?.minimumStock ?? 0) || 0 } } }),
      this.prisma.inventoryItem.count({ where: { isActive: true, clinicId, currentStock: 0 } }),
      this.prisma.inventoryBatch.count({ where: { isActive: true, currentQuantity: { gt: 0 }, inventoryItem: { clinicId }, expirationDate: { gte: new Date(), lte: new Date(Date.now() + EXPIRING_SOON_DAYS * 86400000) } } }),
      this.prisma.inventoryBatch.count({ where: { isActive: true, currentQuantity: { gt: 0 }, inventoryItem: { clinicId }, expirationDate: { lt: new Date() } } }),
    ]);
    return { totalItems: total, lowStockCount: lowStock, outOfStockCount: outOfStock, expiringSoonCount: expiringSoon, expiredCount: expired, estimatedValue: null };
  }

  async getLowStockItems(clinicId: string) {
    return this.prisma.inventoryItem.findMany({ where: { isActive: true, clinicId, currentStock: { lte: Number(this.prisma.inventoryItem.fields?.minimumStock ?? 0) || 0 } }, orderBy: { currentStock: 'asc' } });
  }

  async getExpiringBatches(clinicId: string) {
    return this.prisma.inventoryBatch.findMany({ where: { isActive: true, currentQuantity: { gt: 0 }, inventoryItem: { clinicId }, expirationDate: { lte: new Date(Date.now() + EXPIRING_SOON_DAYS * 86400000) } }, orderBy: { expirationDate: 'asc' }, include: { inventoryItem: true } });
  }
}
