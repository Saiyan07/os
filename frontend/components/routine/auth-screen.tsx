'use client'

import { useState } from 'react'
import { Activity } from 'lucide-react'

type AuthScreenProps = {
  onSignIn: (email: string, password: string) => Promise<void>
  onSignUp: (email: string, password: string) => Promise<void>
  sessionError: string
  onRetrySession: () => void
}

export function AuthScreen({
  onSignIn,
  onSignUp,
  sessionError,
  onRetrySession,
}: AuthScreenProps) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setPending(true)
    setError('')
    try {
      await (isRegistering ? onSignUp : onSignIn)(email, password)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Could not sign in.'
      if (message.includes('failed: 401')) setError('Email or password is incorrect.')
      else if (message.includes('failed: 409')) setError('An account with this email already exists.')
      else setError(message)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border bg-card p-7 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Activity className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">RoutineOS</h1>
            <p className="text-sm text-muted-foreground">
              {isRegistering ? 'Create your account' : 'Sign in to your account'}
            </p>
          </div>
        </div>

        {sessionError && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-caffeine/40 bg-caffeine/10 px-3 py-2 text-sm" role="alert">
            <span>{sessionError}</span>
            <button type="button" onClick={onRetrySession} className="font-medium underline underline-offset-2">
              Retry
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              className="h-10 rounded-xl border border-input bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input
              type="password"
              name="password"
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              minLength={8}
              maxLength={128}
              required
              className="h-10 rounded-xl border border-input bg-background px-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <button
            type="submit"
            disabled={pending}
            className="mt-1 h-10 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {pending ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          {isRegistering ? 'Already have an account?' : 'New to RoutineOS?'}{' '}
          <button
            type="button"
            onClick={() => {
              setError('')
              setIsRegistering((current) => !current)
            }}
            className="font-medium text-foreground underline underline-offset-2"
          >
            {isRegistering ? 'Sign in' : 'Create account'}
          </button>
        </p>
        {isRegistering && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            The first account created will receive existing unassigned records.
          </p>
        )}
      </section>
    </main>
  )
}
