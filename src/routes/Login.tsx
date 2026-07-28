import { useState } from 'react'
import { isLocalMode, repo } from '@/repo'
import { Button } from '@/components/ui/Button'
import { Field, TextInput } from '@/components/ui/Field'

type Mode = 'sign-in' | 'sign-up' | 'magic-link'

export function Login() {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      if (mode === 'magic-link') {
        await repo.signInWithMagicLink(email)
        setNotice(`Check ${email} for a sign-in link.`)
      } else if (mode === 'sign-up') {
        const user = await repo.signUpWithPassword(email, password)
        if (!user) setNotice(`Check ${email} to confirm your address, then sign in.`)
      } else {
        await repo.signInWithPassword(email, password)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2">
          <svg viewBox="0 0 20 20" className="size-6" aria-hidden>
            <rect x="1" y="3" width="4" height="14" rx="1" className="fill-primary" />
            <rect x="6.5" y="3" width="4" height="14" rx="1" className="fill-primary opacity-70" />
            <rect x="12" y="3" width="4" height="14" rx="1" className="fill-cell-empty" />
          </svg>
          <h1 className="text-md font-semibold text-ink">Past Paper Tracker</h1>
        </div>

        <p className="mb-6 text-sm text-muted">
          {isLocalMode
            ? 'No Supabase project is configured, so this runs in local mode. Enter any email to start — your data stays in this browser.'
            : 'Sign in to sync your attempts across devices.'}
        </p>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Email" required>
            {({ id }) => (
              <TextInput
                id={id}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@school.edu"
              />
            )}
          </Field>

          {mode !== 'magic-link' && !isLocalMode && (
            <Field
              label="Password"
              required
              hint={mode === 'sign-up' ? 'At least 6 characters.' : undefined}
            >
              {({ id, describedBy }) => (
                <TextInput
                  id={id}
                  aria-describedby={describedBy}
                  type="password"
                  autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </Field>
          )}

          {error && (
            <p role="alert" className="rounded-md bg-danger-quiet px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-md bg-primary-quiet px-3 py-2 text-sm text-primary">
              {notice}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" loading={busy}>
            {isLocalMode
              ? 'Start tracking'
              : mode === 'sign-up'
                ? 'Create account'
                : mode === 'magic-link'
                  ? 'Send sign-in link'
                  : 'Sign in'}
          </Button>
        </form>

        {!isLocalMode && (
          <div className="mt-5 flex flex-col gap-1.5 text-sm">
            {mode !== 'sign-in' && (
              <button
                type="button"
                onClick={() => setMode('sign-in')}
                className="cursor-pointer text-left text-primary hover:underline"
              >
                Sign in with a password
              </button>
            )}
            {mode !== 'sign-up' && (
              <button
                type="button"
                onClick={() => setMode('sign-up')}
                className="cursor-pointer text-left text-primary hover:underline"
              >
                Create an account
              </button>
            )}
            {mode !== 'magic-link' && (
              <button
                type="button"
                onClick={() => setMode('magic-link')}
                className="cursor-pointer text-left text-primary hover:underline"
              >
                Email me a sign-in link instead
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
