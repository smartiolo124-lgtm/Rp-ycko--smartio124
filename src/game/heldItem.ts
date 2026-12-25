import { getPlayerBackpack } from './engine';
import { getZabkaItemById, ZabkaItemSpec } from './realEstate';
import { BackpackItemStack, SaveGame } from './types';

export type HeldItemVisualKind =
  | 'cigarette'
  | 'vape'
  | 'beer'
  | 'bottle'
  | 'coffee'
  | 'can'
  | 'food'
  | 'medicine';

/** Strictly holdable scenario items: food, drinks, alcohol, stimulants (cigarettes/vapes), medicine.
 * Explicitly excludes bikes, vehicles, weapons/militaria, parts, real estate, etc. */
const HOLDABLE_CATEGORIES = new Set<ZabkaItemSpec['category']>([
  'stimulants',
  'alcohol',
  'drinks',
  'food',
  'medicine',
]);

export function isHoldableScenarioItem(itemId: string | null | undefined): boolean {
  if (!itemId) return false;
  const spec = getZabkaItemById(itemId);
  if (!spec) return false;
  return HOLDABLE_CATEGORIES.has(spec.category);
}

export interface HeldScenarioItemInfo {
  itemId: string;
  spec: ZabkaItemSpec;
  stack: BackpackItemStack;
  visualKind: HeldItemVisualKind;
  actionLabel: string;
  unitsLabel: string;
}

export function getHeldVisualKind(spec: ZabkaItemSpec): HeldItemVisualKind {
  const id = spec.id.toLowerCase();
  const name = spec.name.toLowerCase();
  if (spec.isVape || id.includes('vape') || id.includes('epapieros') || id.includes('iqos')) {
    return 'vape';
  }
  if (spec.isTobacco || spec.category === 'stimulants' || id.includes('cigar') || name.includes('papieros')) {
    return 'cigarette';
  }
  if (spec.category === 'alcohol') {
    if (id.includes('beer') || name.includes('piwo')) return 'beer';
    return 'bottle';
  }
  if (spec.category === 'drinks') {
    if (id.includes('coffee') || id.includes('espresso') || name.includes('kaw')) return 'coffee';
    if (id.includes('energol') || id.includes('cola') || id.includes('can') || id.includes('puszk')) return 'can';
    return 'bottle';
  }
  if (spec.category === 'medicine') {
    return 'medicine';
  }
  return 'food';
}

export function getHeldQuickActionLabel(spec: ZabkaItemSpec): string {
  if (spec.isVape) return 'Zaciągnij';
  if (spec.isTobacco || spec.actionVerb === 'Zapal') return 'Zapal';
  if (spec.category === 'alcohol') return 'Łyk';
  if (spec.category === 'drinks') return 'Wypij';
  if (spec.category === 'food') return 'Zjedz';
  if (spec.category === 'medicine') return 'Zażyj';
  return spec.actionVerb || 'Użyj';
}

function formatStackUnitsLabel(spec: ZabkaItemSpec, stack: BackpackItemStack): string {
  if (spec.isPack) {
    const packSize = spec.packSize || 20;
    const left = typeof stack.packUnitsLeft === 'number' ? stack.packUnitsLeft : packSize;
    return stack.quantity > 1
      ? `${left}/${packSize} · ×${stack.quantity}`
      : `${left}/${packSize} szt.`;
  }
  return `×${stack.quantity}`;
}

export function getHeldScenarioItemInfo(save: SaveGame): HeldScenarioItemInfo | null {
  const itemId = save.heldItemId;
  if (!itemId || !isHoldableScenarioItem(itemId)) return null;
  const spec = getZabkaItemById(itemId);
  if (!spec) return null;
  const backpack = getPlayerBackpack(save);
  const stack = backpack.find((s) => s.itemId === itemId && s.quantity > 0);
  if (!stack) return null;
  return {
    itemId,
    spec,
    stack,
    visualKind: getHeldVisualKind(spec),
    actionLabel: getHeldQuickActionLabel(spec),
    unitsLabel: formatStackUnitsLabel(spec, stack),
  };
}

export function getHoldableBackpackItems(save: SaveGame): HeldScenarioItemInfo[] {
  const backpack = getPlayerBackpack(save);
  const list: HeldScenarioItemInfo[] = [];
  for (const stack of backpack) {
    if (stack.quantity <= 0) continue;
    if (!isHoldableScenarioItem(stack.itemId)) continue;
    const spec = getZabkaItemById(stack.itemId);
    if (!spec) continue;
    list.push({
      itemId: stack.itemId,
      spec,
      stack,
      visualKind: getHeldVisualKind(spec),
      actionLabel: getHeldQuickActionLabel(spec),
      unitsLabel: formatStackUnitsLabel(spec, stack),
    });
  }
  return list;
}
