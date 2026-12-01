/**
 * Local fixture items for the selectable list contract lab.
 * Includes a disabled middle item to test keyboard skipping and click rejection.
 */
export const DEFAULT_ITEMS = [
  { id: 'alpha', label: 'Alpha', disabled: false },
  { id: 'beta', label: 'Beta (Disabled)', disabled: true },
  { id: 'gamma', label: 'Gamma', disabled: false },
]

/**
 * Resolves the canonical selection invariant connecting input (items, selectedId)
 * to output state:
 *   1. When items is empty or no enabled item matches selectedId, effectiveId is null
 *      and resolvedLabel is "None".
 *   2. Disabled items can never satisfy the active selection invariant.
 *   3. At most one enabled item can match effectiveId.
 */
export function resolveSelectionInvariant(items, selectedId) {
  const safeItems = Array.isArray(items) ? items : []
  const matches = safeItems.filter(
    (item) => item.id === selectedId && !item.disabled
  )
  const effectiveItem = matches.length === 1 ? matches[0] : null
  const invariantHolds =
    selectedId === null
      ? effectiveItem === null
      : safeItems.some((item) => item.id === selectedId && !item.disabled)
        ? matches.length === 1 && effectiveItem !== null
        : effectiveItem === null

  return {
    effectiveId: effectiveItem ? effectiveItem.id : null,
    resolvedLabel: effectiveItem ? effectiveItem.label : 'None',
    enabledCount: safeItems.filter((item) => !item.disabled).length,
    invariantHolds,
  }
}

/**
 * Finds the next enabled item ID starting from currentActiveId in direction +1 or -1.
 */
export function findNextEnabledId(items, currentActiveId, direction) {
  const enabledItems = items.filter((item) => !item.disabled)
  if (enabledItems.length === 0) return null

  const currentIdx = enabledItems.findIndex((item) => item.id === currentActiveId)
  if (currentIdx === -1) {
    return direction >= 0
      ? enabledItems[0].id
      : enabledItems[enabledItems.length - 1].id
  }

  const nextIdx =
    (currentIdx + direction + enabledItems.length) % enabledItems.length
  return enabledItems[nextIdx].id
}
