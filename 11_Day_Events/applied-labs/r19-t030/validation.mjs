const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function canSubmit(name, email) {
  return Boolean(name.trim()) && EMAIL.test(email.trim())
}

export function normalizePayload(name, email) {
  return { name: name.trim(), email: email.trim().toLowerCase() }
}
