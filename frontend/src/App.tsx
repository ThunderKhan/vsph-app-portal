import { useState, type FocusEvent, type FormEvent } from 'react'

// Tabler outline geometry for the book and arrow icons is
// adapted from VSPH Leads (v3.41.1, MIT). See public/licenses/tabler-icons.txt.
// Other simple line icons use the same 24-unit grid and currentColor.
const icons = {
  mail: ['M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z', 'M3 7l9 6l9 -6'],
  eye: ['M2 12s3.5 -7 10 -7s10 7 10 7s-3.5 7 -10 7s-10 -7 -10 -7z','M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'],
  'eye-off': ['M3 3l18 18','M9.6 5.3a12 12 0 0 1 2.4 -.3c6.5 0 10 7 10 7a20 20 0 0 1 -4 4.7','M6.1 6.1c-2.7 2.3 -4.1 5.9 -4.1 5.9s3.5 7 10 7a11 11 0 0 0 4.2 -.8','M10 10a3 3 0 0 0 4 4'],
  arrow: ['M5 12l14 0','M13 18l6 -6','M13 6l6 6'],
  crm: ['M4 5h16v14H4z','M4 9h16','M8 5v4','M8 13h3','M14 13h2','M8 16h8'],
  lms: ['M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6l0 13','M12 6l0 13','M21 6l0 13'],
} as const

function Icon({ name, className }: { name: keyof typeof icons; className?: string }) {
  return <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {icons[name].map((path, index) => <path key={index} d={path} />)}
  </svg>
}

function Intro() {
  return <aside className="portal-intro" aria-labelledby="intro-heading">
    <div className="intro-content">
      <h1 id="intro-heading">Your VSPH<br />{' '}apps, <em>together.</em></h1>
      <p className="intro-copy">Your CRM and LMS,<br />{' '}in one workspace.</p>
      <div className="suite">
        <ul aria-label="VSPH applications">
          <li><Icon name="crm" /><span><strong>CRM</strong><small>Customer management</small></span></li>
          <li><Icon name="lms" /><span><strong>LMS</strong><small>Learning management</small></span></li>
        </ul>
      </div>
    </div>
  </aside>
}

type Field = 'email' | 'password'
type FieldErrors = Partial<Record<Field, string>>

function validationMessage(field: Field, input: HTMLInputElement): string | undefined {
  // Use native constraint validity only; never read the user's input text.
  if (input.validity.valid) return undefined
  if (input.validity.valueMissing) {
    return field === 'email' ? 'Enter a fictional work email.' : 'Enter a fictional password.'
  }
  if (field === 'email' && input.validity.typeMismatch) return 'Use an email address like name@example.invalid.'
  return field === 'email' ? 'Check the email format.' : 'Check the password field.'
}

function FieldError({ field, message }: { field: Field; message?: string }) {
  return message ? <p id={`${field}-error`} role="alert" className="field-error">{message}</p> : null
}

function SignInForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})

  function onFieldBlur(field: Field, event: FocusEvent<HTMLDivElement>) {
    if (submitted) return
    // The reveal toggle is part of the password field, so moving focus within
    // that field must not show a validation error.
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    const input = event.currentTarget.querySelector('input')
    if (!input) return
    const message = validationMessage(field, input)
    setErrors(previous => previous[field] === message ? previous : { ...previous, [field]: message })
  }

  function onFieldInput(field: Field, input: HTMLInputElement) {
    // Once shown, preserve errors until the field is actually valid. Untouched
    // fields get their first feedback on blur or a submit attempt. Native
    // input events also cover pasting the same text after form.reset().
    const message = validationMessage(field, input)
    setErrors(previous => previous[field] && previous[field] !== message ? { ...previous, [field]: message } : previous)
    if (submitted) setSubmitted(false)
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Preview-only: inspect native constraint flags, not credential values.
    // No API calls, credential reads, logs, storage, sessions or navigation.
    event.preventDefault()
    const form = event.currentTarget
    const email = form.querySelector<HTMLInputElement>('#email')
    const password = form.querySelector<HTMLInputElement>('#password')
    if (!email || !password) return
    const next = { email: validationMessage('email', email), password: validationMessage('password', password) }
    setErrors(next)
    if (next.email || next.password) {
      setSubmitted(false)
      const firstInvalid = next.email ? email : password
      firstInvalid.focus()
      return
    }
    form.reset()
    setErrors({})
    setShowPassword(false)
    setSubmitted(true)
  }

  return <div className="signin-content">
    <div className="signin-heading">
      <h2 id="signin-heading">Sign in to VSPH</h2>
      <p id="preview-hint">Preview only. Use fictional credentials.</p>
    </div>

    <form aria-labelledby="signin-heading" aria-describedby="preview-hint" noValidate onSubmit={onSubmit}>
      <div className="form-field" onBlur={event => onFieldBlur('email', event)}>
        <label htmlFor="email">Work email</label>
        <div className="input-wrap">
          <input id="email" type="email" placeholder="name@example.invalid" autoComplete="off" required spellCheck={false} autoCapitalize="none" autoCorrect="off"
            aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined}
            onInput={event => onFieldInput('email', event.currentTarget)} />
          <Icon name="mail" />
        </div>
        <FieldError field="email" message={errors.email} />
      </div>

      <div className="form-field" onBlur={event => onFieldBlur('password', event)}>
        <label htmlFor="password">Password</label>
        <div className="input-wrap">
          <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="off" required spellCheck={false} autoCapitalize="none" autoCorrect="off"
            aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? 'password-error' : undefined}
            onInput={event => onFieldInput('password', event.currentTarget)} />
          <button className="password-toggle" aria-controls="password" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} type="button" onClick={() => setShowPassword(value => !value)}>
            <Icon name={showPassword ? 'eye-off' : 'eye'} />
          </button>
        </div>
        <FieldError field="password" message={errors.password} />
      </div>

      <button className="primary-action" type="submit"><span>Try sign-in</span><Icon name="arrow" /></button>

      {submitted && <p className="form-status" role="status">Sign-in isn’t available in this preview. Nothing was sent.</p>}
    </form>

    <div className="access-help"><span>Need access?</span> Contact your organization’s administrator.</div>
  </div>
}

export default function App() {
  return <main className="portal">
    <Intro />
    <section className="signin-panel" aria-labelledby="signin-heading">
      <header className="panel-header">
        <div className="brand">
          <img src="/branding/vsph-logo.svg" alt="VSPH" width="124" height="48" />
          <span className="brand-divider" aria-hidden="true" />
          <span className="brand-caption">App Portal</span>
        </div>
        <span className="preview-label">UI preview</span>
      </header>

      <SignInForm />

      <footer className="panel-footer">
        <span>© VSPH Global</span>
      </footer>
    </section>
  </main>
}
