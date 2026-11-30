import React, { useState } from 'react'
import { canSubmit, normalizePayload } from './validation.mjs'

export function ContactForm() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState({})
  const [payload, setPayload] = useState(null)

  function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!name.trim()) nextErrors.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.'
    setErrors(nextErrors)
    setPayload(null)
    if (canSubmit(name, email)) setPayload(normalizePayload(name, email))
  }

  return <main>
    <h1>Contact form</h1>
    <form onSubmit={submit} noValidate>
      <label htmlFor="name">Name</label>
      <input id="name" name="name" value={name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} onChange={event => setName(event.target.value)} />
      {errors.name && <p id="name-error" role="alert">{errors.name}</p>}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" value={email} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} onChange={event => setEmail(event.target.value)} />
      {errors.email && <p id="email-error" role="alert">{errors.email}</p>}
      <button type="submit">Submit</button>
    </form>
    {payload && <output aria-label="Submitted payload">{JSON.stringify(payload)}</output>}
  </main>
}
