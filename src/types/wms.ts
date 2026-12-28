export type RequestStatus = 'Pending' | 'Approved' | 'Issued' | 'Rejected';

export type ActiveTab = 'request' | 'history' | 'inventory';

export type TopNavSection = 'dashboard' | 'requester' | 'storage' | 'products' | 'history';

export type RackStatus = 'empty' | 'partial' | 'full';

export type MovementType = 'IN' | 'OUT' | 'REQUEST';

export interface PartRecord {
  id: string;
  orgId: 'pt-stn';
  itemCode: string;
  itemName: string;
  mainLevel: string;
  level1: string;
  level2: string;
  level3: string;
  colors: string[];
  unit: string;
  currentStock: number;
  minStock: number;
  defaultLocation: string;
  defaultFactory: string;
  hasPhoto: boolean;
  iconKey: string;
  updatedAt: string;
  updatedBy: string;
}

export interface PartAsset {
  orgId: 'pt-stn';
  partId: string;
  itemCode: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CartItem {
  cartId: string;
  partId: string;
  itemCode: string;
  itemName: string;
  itemColor: string;
  quantity: number;
  unit: string;
  reason: string;
  factoryArea: string;
  warehouseLocation: string;
}

export interface RequestLineItem {
  id: string;
  partId: string;
  itemCode: string;
  itemName: string;
  itemColor: string;
  quantity: number;
  unit: string;
  reason: string;
  factoryArea: string;
  warehouseLocation: string;
}

export interface RequestAttachment {
  id: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf' | 'text/plain';
  dataUrl: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface MaterialRequest {
  id: string;
  requestId: string;
  requesterUid: string;
  requesterEmail: string;
  requesterHrmid: string;
  requesterName: string;
  requesterDept: string;
  warehouseLocation: string;
  factoryArea: string;
  totalItems: number;
  totalQuantity: number;
  status: RequestStatus;
  notes: string;
  dateKey: string;
  createdAt: string;
  updatedAt: string;
  items: RequestLineItem[];
  files?: RequestAttachment[];
}

export interface UserProfile {
  uid: string;
  hrmid: string;
  fullName: string;
  department: string;
  photoDataUrl: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  partId: string;
  itemCode: string;
  type: MovementType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  note: string;
  actorUid: string;
  actorName: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

// Blueprint-synchronized validation constraints
export const WMS_LIMITS = {
  ORG_ID: 'pt-stn' as const,
  ITEM_CODE_MIN: 2,
  ITEM_CODE_MAX: 40,
  ITEM_CODE_PATTERN: /^[A-Za-z0-9_-]+$/,
  ITEM_NAME_MIN: 2,
  ITEM_NAME_MAX: 160,
  MAIN_LEVEL_MAX: 20,
  LEVEL_MAX: 60,
  COLORS_MAX: 10,
  UNIT_MAX: 20,
  LOCATION_MAX: 80,
  FACTORY_MAX: 40,
  REASON_MAX: 240,
  NOTES_MAX: 500,
  ASSET_MAX_BYTES: 240000,
  PROFILE_PHOTO_MAX_BYTES: 170000,
  MAX_STOCK: 1000000,
} as const;

export const WAREHOUSE_LOCATIONS = [
  'PK INDONESIA GROBOGAN',
  'CENTRAL WH',
  'SEMARANG PLANT WH',
  'SURABAYA DEPOT',
] as const;

export const FACTORY_AREAS = ['I-GA1', 'PIGB', 'I-GA2', 'PKG-B', 'ELC-1'] as const;

export const ITEM_UNITS = ['PC', 'SET', 'BOX', 'UNIT', 'PAIR', 'MTR', 'ROLL'] as const;
