import { PartRecord, RackStatus } from '../types/wms';

export const RACK_LINES = 24;
export const RACK_ROWS = 17;

export const RACK_BANKS = [
  { id: 'bank-a', label: 'Zone A (Lines 1–8)', pairs: [[1, 2], [3, 4], [5, 6], [7, 8]] },
  { id: 'bank-b', label: 'Zone B (Lines 9–16)', pairs: [[9, 10], [11, 12], [13, 14], [15, 16]] },
  { id: 'bank-c', label: 'Zone C (Lines 17–24)', pairs: [[17, 18], [19, 20], [21, 22], [23, 24]] },
] as const;

export const getSlotKey = (line: number, row: number): string =>
  `L${String(line).padStart(2, '0')}-R${String(row).padStart(2, '0')}`;

/**
 * Generates an initial realistic warehouse rack occupancy map matching the
 * 3-bank industrial layout (24 lines x 17 rows = 408 rack positions).
 */
export function buildInitialRackMap(): Record<string, RackStatus> {
  const map: Record<string, RackStatus> = {};

  for (let line = 1; line <= RACK_LINES; line++) {
    for (let row = 1; row <= RACK_ROWS; row++) {
      const key = getSlotKey(line, row);
      map[key] = 'empty';
    }
  }

  // Realistic clustered storage blocks mirroring the reference layout
  const fullCoords: Array<[number, number]> = [
    // Bank A
    [1, 17], [2, 1], [2, 2], [2, 3], [2, 17],
    [3, 1], [3, 2], [3, 3], [4, 1], [4, 2], [4, 3], [4, 5], [4, 6], [4, 7],
    [6, 1], [6, 2], [6, 3], [6, 15], [6, 16], [6, 17],
    [8, 4], [8, 5], [8, 6], [8, 16],
    // Bank B
    [10, 1], [10, 2], [10, 3], [10, 16], [10, 17],
    [12, 5], [12, 6], [12, 7],
    [14, 1], [14, 2], [14, 9], [14, 10], [14, 11],
    [16, 1], [16, 2], [16, 3], [16, 17],
    // Bank C
    [18, 1], [18, 2], [18, 3], [18, 15], [18, 16],
    [20, 5], [20, 6],
    [22, 3], [22, 4], [22, 5], [22, 15], [22, 16],
    [24, 1], [24, 2], [24, 3],
  ];

  const partialCoords: Array<[number, number]> = [
    // Bank A
    [1, 6], [1, 7], [1, 8], [1, 12],
    [3, 10], [3, 11], [3, 12], [3, 13], [3, 14],
    [5, 6], [5, 7], [5, 8], [5, 14],
    [7, 10], [7, 11], [7, 12],
    // Bank B
    [9, 6], [9, 7], [9, 8], [9, 13], [9, 14], [9, 15],
    [11, 10], [11, 11], [11, 12],
    [13, 15], [13, 16], [13, 17],
    [15, 13], [15, 14],
    // Bank C
    [17, 10], [17, 11], [17, 12],
    [19, 9], [19, 10], [19, 11],
    [21, 10], [21, 11], [21, 12],
    [23, 14], [23, 15], [23, 16], [23, 17],
  ];

  fullCoords.forEach(([l, r]) => {
    map[getSlotKey(l, r)] = 'full';
  });
  partialCoords.forEach(([l, r]) => {
    map[getSlotKey(l, r)] = 'partial';
  });

  return map;
}

export function getRackStats(rackMap: Record<string, RackStatus>) {
  const total = RACK_LINES * RACK_ROWS;
  let full = 0;
  let partial = 0;
  let empty = 0;

  for (let line = 1; line <= RACK_LINES; line++) {
    for (let row = 1; row <= RACK_ROWS; row++) {
      const status = rackMap[getSlotKey(line, row)] ?? 'empty';
      if (status === 'full') full++;
      else if (status === 'partial') partial++;
      else empty++;
    }
  }

  return {
    total,
    full,
    partial,
    empty,
    used: full + partial,
    fullPct: Math.round((full / total) * 100),
    partialPct: Math.round((partial / total) * 100),
    emptyPct: Math.round((empty / total) * 100),
  };
}

/**
 * Deterministically assigns a catalog part to a rack bin for quick inspection
 * and one-click jump to the Part Requester System.
 */
export function getAssignedPartForSlot(
  line: number,
  row: number,
  parts: PartRecord[]
): PartRecord | null {
  if (parts.length === 0) return null;
  const idx = ((line - 1) * RACK_ROWS + (row - 1)) % parts.length;
  return parts[idx];
}
