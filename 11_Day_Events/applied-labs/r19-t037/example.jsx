import React, { useState } from 'react'
import { validateFormValues } from './validation.js'

export default function ControlledFormValidationLab() {
  const [values, setValues] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState({ name: '', email: '' })
  const [submittedPayload, setSubmittedPayload] = useState(null)
  const [submissionCount, setSubmissionCount] = useState(0)

  const trace = validateFormValues(values)

  const handleFieldChange = (field) => (event) => {
    const nextValues = { ...values, [field]: event.target.value }
    setValues(nextValues)

    // Clear an active inline error immediately once that field becomes valid.
    if (errors[field]) {
      const nextCheck = validateFormValues(nextValues)
      setErrors((prev) => ({ ...prev, [field]: nextCheck.errors[field] }))
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const result = validateFormValues(values)
    setErrors(result.errors)

    if (!result.isValid) {
      return
    }

    setSubmittedPayload(result.payload)
    setSubmissionCount((count) => count + 1)
  }

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '540px',
        margin: '32px auto',
        padding: '0 16px',
      }}
    >
      <h1>Controlled Form Validation</h1>
      <p style={{ color: '#475569' }}>
        Controlled inputs track raw values on <code>onChange</code>, validate on{' '}
        <code>onSubmit</code>, block invalid submissions, and emit one normalized
        payload on valid submit.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: '12px' }}>
          <label
            htmlFor="name-input"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Name
          </label>
          <input
            id="name-input"
            name="name"
            type="text"
            value={values.name}
            onChange={handleFieldChange('name')}
            aria-invalid={errors.name ? 'true' : 'false'}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {errors.name && (
            <p
              role="alert"
              data-testid="name-error"
              style={{ color: '#b91c1c', margin: '4px 0 0', fontSize: '0.9rem' }}
            >
              {errors.name}
            </p>
          )}
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label
            htmlFor="email-input"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Email
          </label>
          <input
            id="email-input"
            name="email"
            type="email"
            value={values.email}
            onChange={handleFieldChange('email')}
            aria-invalid={errors.email ? 'true' : 'false'}
            style={{ width: '100%', padding: '8px', boxSizing: 'border-box' }}
          />
          {errors.email && (
            <p
              role="alert"
              data-testid="email-error"
              style={{ color: '#b91c1c', margin: '4px 0 0', fontSize: '0.9rem' }}
            >
              {errors.email}
            </p>
          )}
        </div>

        <button type="submit">Submit</button>
      </form>

      <section
        data-testid="worked-trace"
        style={{
          marginTop: '18px',
          padding: '12px',
          borderRadius: '8px',
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
        }}
      >
        <h2 style={{ margin: '0 0 8px', fontSize: '1rem' }}>
          Worked Trace: Input → Intermediate State → Output
        </h2>
        <p data-testid="intermediate-state" style={{ margin: '0 0 8px' }}>
          Intermediate: trimmedName=<code>{JSON.stringify(trace.intermediate.trimmedName)}</code>,{' '}
          normalizedEmail=<code>{JSON.stringify(trace.intermediate.normalizedEmail)}</code>
        </p>
        <p data-testid="submission-count" style={{ margin: '0 0 8px' }}>
          Submission count: <strong>{submissionCount}</strong>
        </p>
        <pre data-testid="normalized-payload" style={{ margin: 0 }}>
          {submittedPayload ? JSON.stringify(submittedPayload, null, 2) : 'null'}
        </pre>
      </section>
    </main>
  )
}
