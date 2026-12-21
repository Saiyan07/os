'use client'

import { AuthProvider, useAuth } from '@/lib/auth-context'
import { Dashboard } from './dashboard'
import { AuthScreen } from './auth-screen'

export function AccountGate() {
  return (
    <AuthProvider>
      <AccountContent />
    </AuthProvider>
  )
}

function AccountContent() {
  const { account, isReady, sessionError, retrySession, signIn, signUp, signOut } = useAuth()

  if (!isReady) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground" role="status">
        Loading your account…
      </main>
    )
  }

  if (!account) {
    return (
      <AuthScreen
        onSignIn={signIn}
        onSignUp={signUp}
        sessionError={sessionError}
        onRetrySession={retrySession}
      />
    )
  }
  return <Dashboard account={account} onSignOut={signOut} />
}
