import React, { useState } from 'react'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ControlledFormValidation() {
  const [values, setValues] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState({})
  const [payload, setPayload] = useState(null)
  const [submissionCount, setSubmissionCount] = useState(0)

  const handleChange = (event) => {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)

    // Recheck after an attempted submit so a valid edit clears its error in place.
    if (Object.keys(errors).length > 0) {
      setErrors(validate(nextValues))
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setPayload({ name: values.name.trim(), email: values.email.trim().toLowerCase() })
    setSubmissionCount((count) => count + 1)
  }

  return (
    <main>
      <h1>Controlled form validation</h1>
      <p>Enter a name and a valid email address.</p>
      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" value={values.name} onChange={handleChange} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />
          {errors.name && <p id="name-error" role="alert">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" value={values.email} onChange={handleChange} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />
          {errors.email && <p id="email-error" role="alert">{errors.email}</p>}
        </div>
        <button type="submit">Submit</button>
      </form>
      <p aria-live="polite">Payload submissions: <output data-testid="submission-count">{submissionCount}</output></p>
      {payload && <pre aria-label="Normalized payload">{JSON.stringify(payload)}</pre>}
    </main>
  )
}

function validate(values) {
  const errors = {}
  if (!values.name.trim()) errors.name = 'Enter your name.'
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.'
  return errors
}
