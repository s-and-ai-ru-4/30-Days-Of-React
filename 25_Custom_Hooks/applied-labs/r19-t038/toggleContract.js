/**
 * Explicit toggle input parser for the R19-T038 failure-and-recovery contract.
 * Rejects empty or non-boolean text without corrupting existing hook state,
 * and allows clean recovery on the next valid "true" or "false" input.
 */
export function parseExplicitToggleInput(rawInput) {
  const normalized = String(rawInput ?? '').trim().toLowerCase()

  if (normalized === '') {
    return {
      ok: false,
      error: 'Empty command: enter "true" or "false".',
    }
  }

  if (normalized === 'true') {
    return { ok: true, value: true, error: null }
  }

  if (normalized === 'false') {
    return { ok: true, value: false, error: null }
  }

  return {
    ok: false,
    error: `Invalid toggle value "${String(rawInput).trim()}": expected "true" or "false".`,
  }
}
