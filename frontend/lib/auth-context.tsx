'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  fetchCurrentAccount,
  loginAccount,
  registerAccount,
  setAccessToken,
} from './api'
import type { Account, AuthSession } from './types'

type AuthContextValue = {
  account: Account | null
  isReady: boolean
  sessionError: string
  retrySession: () => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)
const TOKEN_STORAGE_KEY = 'routineos-access-token'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [sessionError, setSessionError] = useState('')

  const signOut = useCallback(() => {
    setAccessToken(null)
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    setAccount(null)
    setSessionError('')
  }, [])

  const acceptSession = useCallback((session: AuthSession) => {
    setAccessToken(session.access_token)
    window.localStorage.setItem(TOKEN_STORAGE_KEY, session.access_token)
    setAccount(session.user)
    setSessionError('')
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    acceptSession(await loginAccount(email, password))
  }, [acceptSession])

  const signUp = useCallback(async (email: string, password: string) => {
    acceptSession(await registerAccount(email, password))
  }, [acceptSession])

  const retrySession = useCallback(() => {
    setIsReady(false)
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY)
    setAccessToken(storedToken)
    if (!storedToken) {
      setAccount(null)
      setSessionError('')
      setIsReady(true)
      return
    }

    setSessionError('')
    void fetchCurrentAccount()
      .then(setAccount)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.message.includes('/auth/me failed: 401')) {
          setAccessToken(null)
          window.localStorage.removeItem(TOKEN_STORAGE_KEY)
          setAccount(null)
          return
        }
        setSessionError('Could not verify your saved session. Check your connection and retry.')
      })
      .finally(() => setIsReady(true))
  }, [])

  useEffect(() => {
    retrySession()
  }, [retrySession])

  useEffect(() => {
    window.addEventListener('routineos:auth-expired', signOut)
    return () => window.removeEventListener('routineos:auth-expired', signOut)
  }, [signOut])

  const value = useMemo(
    () => ({ account, isReady, sessionError, retrySession, signIn, signUp, signOut }),
    [account, isReady, sessionError, retrySession, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
