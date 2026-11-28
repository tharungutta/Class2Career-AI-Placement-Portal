import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authApi } from '@/api/endpoints'
import { registerUnauthorizedHandler } from '@/api/client'
import type { Role, UserDto } from '@/types/api'

interface AuthContextValue {
  user: UserDto | null
  loading: boolean
  sessionExpiredMessage: string | null
  clearSessionExpiredMessage: () => void
  refreshUser: () => Promise<UserDto | null>
  login: (email: string, password: string) => Promise<UserDto>
  loginWithGoogle: (
    credential: string,
    role?: 'STUDENT' | 'RECRUITER' | 'ADMIN',
    companyName?: string
  ) => Promise<UserDto>
  register: (payload: {
    fullName: string
    email: string
    password: string
    role: 'STUDENT' | 'RECRUITER'
    companyName?: string
    department?: string
    graduationYear?: number
    cgpa?: number
  }) => Promise<UserDto>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function dashboardPathForRole(role: Role): string {
  switch (role) {
    case 'STUDENT':
      return '/student/dashboard'
    case 'RECRUITER':
      return '/recruiter/dashboard'
    case 'ADMIN':
      return '/admin/dashboard'
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null)

  const refreshUser = useCallback(async () => {
    try {
      const csrfPromise = authApi.csrf().catch(() => '')
      const current = await authApi.me()
      await csrfPromise
      setUser(current)
      return current
    } catch {
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  useEffect(() => {
    if (!user) return

    let lastPingAt = Date.now()
    const pingIfDue = (force = false) => {
      if (document.visibilityState !== 'visible' && !force) return
      const now = Date.now()
      if (!force && now - lastPingAt < 30_000) return
      lastPingAt = now
      authApi.touch().catch(() => {})
    }

    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        lastPingAt = Date.now()
        authApi.touch().catch(() => {})
      }
    }, 35_000)

    const onActivity = () => pingIfDue(false)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        authApi.touchKeepalive()
      } else {
        authApi.me().then(setUser).catch(() => setUser(null))
      }
    }
    const onPageHide = () => {
      authApi.touchKeepalive()
    }

    window.addEventListener('pointerdown', onActivity, { passive: true })
    window.addEventListener('keydown', onActivity)
    window.addEventListener('pagehide', onPageHide)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.clearInterval(heartbeatId)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
      window.removeEventListener('pagehide', onPageHide)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [user])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser((prev) => {
        if (prev !== null) {
          setSessionExpiredMessage(
            'Your session expired after 2 minutes of inactivity. Sign in again to continue.'
          )
        }
        return null
      })
    })
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const loggedIn = await authApi.login(email, password)
    setSessionExpiredMessage(null)
    setUser(loggedIn)
    return loggedIn
  }, [])

  const loginWithGoogle = useCallback(
    async (credential: string, role?: 'STUDENT' | 'RECRUITER' | 'ADMIN', companyName?: string) => {
      const loggedIn = await authApi.googleLogin(credential, role, companyName)
      setSessionExpiredMessage(null)
      setUser(loggedIn)
      return loggedIn
    },
    []
  )

  const register = useCallback(
    async (payload: {
      fullName: string
      email: string
      password: string
      role: 'STUDENT' | 'RECRUITER'
      companyName?: string
      department?: string
      graduationYear?: number
      cgpa?: number
    }) => {
      const created = await authApi.register(payload)
      setSessionExpiredMessage(null)
      setUser(created)
      return created
    },
    []
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [])

  const clearSessionExpiredMessage = useCallback(() => {
    setSessionExpiredMessage(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpiredMessage,
        clearSessionExpiredMessage,
        refreshUser,
        login,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
