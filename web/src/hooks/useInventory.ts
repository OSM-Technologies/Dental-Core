import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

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

export function useInventory(filter?: any) {
  const { data, loading, error, refetch } = useQuery<any>(ITEMS_QUERY, { variables: { filter: filter || {}, skip: 0, take: 50 } });
  const summary = useQuery<any>(SUMMARY_QUERY);
  const lowStock = useQuery<any>(LOW_STOCK_QUERY);
  const expiring = useQuery<any>(EXPIRING_QUERY);
  const movements = useQuery<any>(MOVEMENTS_QUERY, { variables: { filter: {}, skip: 0, take: 10 } });
  const cats = useQuery<any>(CATEGORIES_QUERY);

  const [stockIn] = useMutation(STOCK_IN);
  const [consume] = useMutation(CONSUME);
  const [adjust] = useMutation(ADJUST);

  const r = () => { refetch(); summary.refetch(); lowStock.refetch(); expiring.refetch(); movements.refetch(); };

  return {
    items: (data?.inventoryItems?.items || []) as InventoryItem[],
    total: data?.inventoryItems?.total || 0,
    summary: summary.data?.inventorySummary as InventorySummary | null,
    lowStockItems: (lowStock.data?.lowStockItems || []) as InventoryItem[],
    expiringBatches: (expiring.data?.expiringBatches || []) as InventoryBatch[],
    recentMovements: (movements.data?.inventoryMovements?.items || []) as InventoryMovement[],
    categories: (cats.data?.inventoryCategories || []) as any[],
    loading: loading || summary.loading,
    error: error?.message || summary.error?.message || null,
    stockIn: (input: any) => stockIn({ variables: { input } }).then(r),
    consume: (input: any) => consume({ variables: { input } }).then(r),
    adjust: (input: any) => adjust({ variables: { input } }).then(r),
    refetch: r,
  };
}
