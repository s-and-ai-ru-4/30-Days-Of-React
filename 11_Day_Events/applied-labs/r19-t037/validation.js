/**
 * Pure validation and normalization pipeline for R19-T037.
 * Traces: raw input -> intermediate trimmed/lowercased state -> validated output payload.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateFormValues({ name = '', email = '' }) {
  const trimmedName = name.trim()
  const normalizedEmail = email.trim().toLowerCase()

  const errors = {
    name: trimmedName.length === 0 ? 'Name is required.' : '',
    email: !EMAIL_PATTERN.test(normalizedEmail)
      ? 'Enter a valid email address.'
      : '',
  }

  const isValid = errors.name === '' && errors.email === ''

  return {
    isValid,
    errors,
    intermediate: {
      rawName: name,
      rawEmail: email,
      trimmedName,
      normalizedEmail,
    },
    payload: isValid ? { name: trimmedName, email: normalizedEmail } : null,
  }
}
