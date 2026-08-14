import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    // Deteksi sesi awal saat aplikasi mount
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Initial auth session error:', error)
      }
      setSession(data?.session ?? null)
      setAuthLoading(false)
    })

    // Listener perubahan status Auth (login/logout/token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthLoading(false)
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  const user = session?.user ?? null
  const isAdmin = Boolean(user)

  const value = {
    session,
    user,
    isAdmin,
    authLoading,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider')
  }
  return context
}
