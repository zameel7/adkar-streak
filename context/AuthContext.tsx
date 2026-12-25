import { Session, User } from '@supabase/supabase-js'
import React, { createContext, PropsWithChildren, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { forgetSyncOwner } from '../lib/sync'

const SUPABASE_NOT_CONFIGURED_ERROR = {
  name: 'SupabaseNotConfigured',
  message: 'Cloud sync isn\'t configured for this build. The app will keep working offline.',
}

// Password-recovery emails link to the web app, which lets the user set a new
// password (web/src/pages/ResetPassword.tsx). This URL must be listed under
// Supabase → Auth → URL Configuration → Redirect URLs.
const RESET_PASSWORD_URL = 'https://adkar.zameel7.me/reset-password'

type AuthProps = {
  user: User | null
  session: Session | null
  initialized?: boolean
  signIn?: (email: string, password: string) => Promise<{ error: any }>
  signUp?: (email: string, password: string) => Promise<{ error: any; needsConfirmation?: boolean }>
  signOut?: () => Promise<void>
  deleteAccount?: () => Promise<{ error: any }>
  resetPassword?: (email: string) => Promise<{ error: any }>
  loading?: boolean
}

export const AuthContext = createContext<Partial<AuthProps>>({})

// Custom hook to read the context values
export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [initialized, setInitialized] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(false)

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured) {
      setInitialized(true)
      return () => {
        mounted = false
      }
    }

    const getInitialSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()

        if (error) {
          console.error('Error getting session:', error)
        } else {
          // Check if session is expired and try to refresh
          if (session && session.expires_at && new Date(session.expires_at * 1000) < new Date()) {
            try {
              const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
              if (refreshError) {
                if (mounted) {
                  setSession(null)
                  setUser(null)
                }
              } else {
                if (mounted) {
                  setSession(refreshData.session)
                  setUser(refreshData.session?.user ?? null)
                }
              }
            } catch (refreshErr) {
              if (mounted) {
                setSession(null)
                setUser(null)
              }
            }
          } else {
            if (mounted) {
              setSession(session)
              setUser(session?.user ?? null)
            }
          }
        }
      } catch (error) {
        console.error('Exception getting initial session:', error);
      } finally {
        if (mounted) {
          setInitialized(true)
        }
      }
    }

    getInitialSession()

    // Listen for changes to authentication state
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (mounted) {
          setSession(session)
          setUser(session ? session.user : null)
          setInitialized(true)
        }
      }
    )

    return () => {
      mounted = false;
      subscription.unsubscribe()
    }
  }, [])

  const withTimeout = async <T,>(p: Promise<T>, ms = 15000): Promise<T> => {
    return await Promise.race([
      p,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`Request timed out after ${ms / 1000}s. Check your internet connection or Supabase URL.`)), ms)
      ),
    ])
  }

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) return { error: SUPABASE_NOT_CONFIGURED_ERROR }
    setLoading(true)
    try {
      const { error } = await withTimeout(supabase.auth.signInWithPassword({ email, password }))
      return { error }
    } catch (e: any) {
      return { error: e }
    } finally {
      setLoading(false)
    }
  }

  const signUp = async (email: string, password: string) => {
    if (!isSupabaseConfigured) return { error: SUPABASE_NOT_CONFIGURED_ERROR }
    setLoading(true)
    try {
      const { data, error } = await withTimeout(supabase.auth.signUp({ email, password }))
      // When email confirmation is disabled in Supabase, signUp returns a session directly.
      return { error, needsConfirmation: !error && !data.session }
    } catch (e: any) {
      return { error: e }
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async (email: string) => {
    if (!isSupabaseConfigured) return { error: SUPABASE_NOT_CONFIGURED_ERROR }
    setLoading(true)
    try {
      const { error } = await withTimeout(
        supabase.auth.resetPasswordForEmail(email, { redirectTo: RESET_PASSWORD_URL })
      )
      return { error }
    } catch (e: any) {
      return { error: e }
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    setLoading(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } catch (e) {
      console.warn('Sign out failed, clearing local session:', e)
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      setSession(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  // Deletes the login and its cloud data (supabase/delete-account.sql).
  // History on this device is kept, as when signing out.
  const deleteAccount = async () => {
    if (!isSupabaseConfigured) return { error: SUPABASE_NOT_CONFIGURED_ERROR }
    setLoading(true)
    try {
      const { error } = await withTimeout(Promise.resolve(supabase.rpc('delete_account')))
      if (error) return { error }

      // The account is gone: from here on, only local cleanup is left.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      setSession(null)
      setUser(null)
      await forgetSyncOwner().catch((e) => console.warn('Could not clear sync owner:', e))
      return { error: null }
    } catch (e: any) {
      return { error: e }
    } finally {
      setLoading(false)
    }
  }

  const value = {
    user,
    session,
    initialized,
    signIn,
    signUp,
    signOut,
    deleteAccount,
    resetPassword,
    loading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}