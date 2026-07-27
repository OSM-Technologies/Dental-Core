import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import type { Page } from '@/types/gql';

export interface InventoryItem {
  id: string; code: string; name: string; description?: string | null;
  categoryId: string; unitOfMeasure: string; itemType: string;
  currentStock: number; minimumStock: number; unitCost?: number | null;
  requiresBatchTracking: boolean; requiresExpirationTracking: boolean;
  locationId?: string | null; isActive: boolean;
  createdById: string; createdAt: string; updatedAt: string;
}

export interface InventoryMovement {
  id: string; inventoryItemId: string; locationId?: string | null; batchId?: string | null;
  movementType: string; quantity: number; unitCost?: number | null;
  previousStock: number; resultingStock: number; reason?: string | null;
  appointmentId?: string | null; treatmentPlanId?: string | null;
  performedById: string; reversedAt?: string | null; reversalReason?: string | null;
  createdAt: string;
}

export interface InventoryBatch {
  id: string; inventoryItemId: string; batchNumber: string;
  expirationDate?: string | null; receivedAt: string;
  initialQuantity: number; currentQuantity: number; unitCost?: number | null; isActive: boolean;
}

export interface InventorySummary {
  totalItems: number; lowStockCount: number; outOfStockCount: number;
  expiringSoonCount: number; expiredCount: number; estimatedValue?: number | null;
}

export interface InventoryCategory {
  id: string;
  name: string;
  isActive: boolean;
}

export interface InventoryMovementInput {
  inventoryItemId: string;
  quantity: number;
  reason?: string;
  batchId?: string;
}

interface InventoryFilter {
  search?: string;
}

interface ItemsQueryData {
  inventoryItems: Page<InventoryItem>;
}

interface SummaryQueryData {
  inventorySummary: InventorySummary;
}

interface LowStockQueryData {
  lowStockItems: InventoryItem[];
}

interface ExpiringQueryData {
  expiringBatches: InventoryBatch[];
}

interface MovementsQueryData {
  inventoryMovements: Page<InventoryMovement>;
}

interface CategoriesQueryData {
  inventoryCategories: InventoryCategory[];
}

interface MovementMutationResult {
  id: string;
  movementType: string;
  quantity: number;
  previousStock: number;
  resultingStock: number;
  reason?: string;
}

const ITEMS_QUERY = gql`query Items($filter: InventoryFilterInput, $skip: Int, $take: Int) {
  inventoryItems(filter: $filter, skip: $skip, take: $take) { items { id code name description categoryId unitOfMeasure itemType currentStock minimumStock unitCost requiresBatchTracking requiresExpirationTracking locationId isActive createdById createdAt updatedAt } total skip take }
}`;
const SUMMARY_QUERY = gql`query Summary { inventorySummary { totalItems lowStockCount outOfStockCount expiringSoonCount expiredCount } }`;
const LOW_STOCK_QUERY = gql`query LowStock { lowStockItems { id code name currentStock minimumStock unitOfMeasure } }`;
const EXPIRING_QUERY = gql`query Expiring { expiringBatches { id inventoryItemId batchNumber expirationDate currentQuantity } }`;
const MOVEMENTS_QUERY = gql`query Movements($filter: MovementFilterInput, $skip: Int, $take: Int) {
  inventoryMovements(filter: $filter, skip: $skip, take: $take) { items { id inventoryItemId movementType quantity previousStock resultingStock reason performedById createdAt } total skip take }
}`;
const CATEGORIES_QUERY = gql`query Cats { inventoryCategories { id name isActive } }`;

const STOCK_IN = gql`mutation StockIn($input: StockMovementInput!) { registerStockEntry(input: $input) { id movementType quantity previousStock resultingStock } }`;
const CONSUME = gql`mutation Consume($input: StockMovementInput!) { registerConsumption(input: $input) { id movementType quantity previousStock resultingStock } }`;
const ADJUST = gql`mutation Adjust($input: AdjustmentInput!) { registerAdjustment(input: $input) { id movementType quantity reason previousStock resultingStock } }`;

export function useInventory(filter?: InventoryFilter) {
  const { data, loading, error, refetch } = useQuery<ItemsQueryData>(ITEMS_QUERY, { variables: { filter: filter || {}, skip: 0, take: 50 } });
  const summary = useQuery<SummaryQueryData>(SUMMARY_QUERY);
  const lowStock = useQuery<LowStockQueryData>(LOW_STOCK_QUERY);
  const expiring = useQuery<ExpiringQueryData>(EXPIRING_QUERY);
  const movements = useQuery<MovementsQueryData>(MOVEMENTS_QUERY, { variables: { filter: {}, skip: 0, take: 10 } });
  const cats = useQuery<CategoriesQueryData>(CATEGORIES_QUERY);

  const [stockIn] = useMutation<MovementMutationResult>(STOCK_IN);
  const [consume] = useMutation<MovementMutationResult>(CONSUME);
  const [adjust] = useMutation<MovementMutationResult>(ADJUST);

  const r = () => { refetch(); summary.refetch(); lowStock.refetch(); expiring.refetch(); movements.refetch(); };

  return {
    items: data?.inventoryItems?.items ?? [],
    total: data?.inventoryItems?.total ?? 0,
    itemsLoading: loading,
    summary: summary.data?.inventorySummary ?? null,
    summaryLoading: summary.loading,
    lowStockItems: lowStock.data?.lowStockItems ?? [],
    lowStockLoading: lowStock.loading,
    expiringBatches: expiring.data?.expiringBatches ?? [],
    expiringLoading: expiring.loading,
    recentMovements: movements.data?.inventoryMovements?.items ?? [],
    movementsLoading: movements.loading,
    categories: cats.data?.inventoryCategories ?? [],
    categoriesLoading: cats.loading,
    error: error?.message || summary.error?.message || null,
    stockIn: (input: InventoryMovementInput) => stockIn({ variables: { input } }).then(r),
    consume: (input: InventoryMovementInput) => consume({ variables: { input } }).then(r),
    adjust: (input: InventoryMovementInput & { reason: string }) => adjust({ variables: { input } }).then(r),
    refetch: r,
  };
}
