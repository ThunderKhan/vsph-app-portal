import { useState, type FormEvent } from 'react'

// Tabler outline geometry for the book, search, arrow and info icons is
// adapted from VSPH Leads (v3.41.1, MIT). See public/licenses/tabler-icons.txt.
// Other simple line icons use the same 24-unit grid and currentColor.
const icons = {
  mail: ['M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z', 'M3 7l9 6l9 -6'],
  eye: ['M2 12s3.5 -7 10 -7s10 7 10 7s-3.5 7 -10 7s-10 -7 -10 -7z','M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0'],
  'eye-off': ['M3 3l18 18','M9.6 5.3a12 12 0 0 1 2.4 -.3c6.5 0 10 7 10 7a20 20 0 0 1 -4 4.7','M6.1 6.1c-2.7 2.3 -4.1 5.9 -4.1 5.9s3.5 7 10 7a11 11 0 0 0 4.2 -.8','M10 10a3 3 0 0 0 4 4'],
  arrow: ['M5 12l14 0','M13 18l6 -6','M13 6l6 6'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0','M12 9h.01','M11 12h1v5h1'],
  crm: ['M4 5h16v14H4z','M4 9h16','M8 5v4','M8 13h3','M14 13h2','M8 16h8'],
  lms: ['M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0','M3 6l0 13','M12 6l0 13','M21 6l0 13'],
  leads: ['M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0','M21 21l-6 -6'],
} as const

function Icon({ name, className }: { name: keyof typeof icons; className?: string }) {
  return <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {icons[name].map((path, index) => <path key={index} d={path} />)}
  </svg>
}

function Intro() {
  return <aside className="portal-intro" aria-labelledby="intro-heading">
    <div className="intro-content">
      <p className="eyebrow"><span className="eyebrow-line" aria-hidden="true" /> VSPH APPLICATION PORTAL</p>
      <h1 id="intro-heading">Your work,<br />{' '}in one <em>place.</em></h1>
      <p className="intro-copy">One workspace for the tools you use<br className="desktop-break" /> across VSPH.</p>
      <div className="suite">
        <p className="suite-label">The VSPH suite</p>
        <ul aria-label="Applications in the VSPH suite">
          <li><span className="suite-icon"><Icon name="crm" /></span><span>CRM</span></li>
          <li><span className="suite-icon"><Icon name="lms" /></span><span>LMS</span></li>
          <li><span className="suite-icon"><Icon name="leads" /></span><span>Leads</span></li>
        </ul>
      </div>
    </div>
  </aside>
}

function SignInForm() {
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // This is deliberately a non-authenticating UI preview. Never read, log,
    // transmit or persist field values; clear the fields after local feedback.
    event.preventDefault()
    event.currentTarget.reset()
    setShowPassword(false)
    setSubmitted(true)
  }

  return <div className="signin-content">
    <div className="signin-heading">
      <h2 id="signin-heading">Sign in to VSPH</h2>
      <p>Use your work account to access the portal.</p>
    </div>

    <form aria-labelledby="signin-heading" aria-describedby="preview-hint" onSubmit={onSubmit}>
      <div className="form-field">
        <label htmlFor="email">Work email</label>
        <div className="input-wrap">
          <input id="email" type="email" placeholder="name@example.com" autoComplete="off" required spellCheck={false} autoCapitalize="none" />
          <Icon name="mail" />
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="password">Password</label>
        <div className="input-wrap">
          <input id="password" type={showPassword ? 'text' : 'password'} placeholder="Enter password" autoComplete="off" required />
          <button className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} type="button" onClick={() => setShowPassword(value => !value)}>
            <Icon name={showPassword ? 'eye-off' : 'eye'} />
          </button>
        </div>
      </div>

      <p id="preview-hint" className="preview-hint"><Icon name="info" /><span>Design preview only. Do not enter real credentials.</span></p>

      <button className="primary-action" type="submit"><span>Sign in</span><Icon name="arrow" /></button>

      {submitted && <p className="form-status" role="status">Authentication is not connected to this preview. No information was submitted.</p>}
    </form>

    <div className="access-help"><span>Need access?</span> Contact your organization administrator.</div>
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
        <span className="preview-label"><span aria-hidden="true" /> UI preview</span>
      </header>

      <SignInForm />

      <footer className="panel-footer">
        <span>© VSPH Global</span>
        <span>Application portal</span>
      </footer>
    </section>
  </main>
}
