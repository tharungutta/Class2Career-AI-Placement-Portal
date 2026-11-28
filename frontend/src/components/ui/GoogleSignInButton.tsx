import { useEffect, useRef, useState } from 'react'
import { authApi } from '@/api/endpoints'

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string
            callback: (response: { credential?: string }) => void
            auto_select?: boolean
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black'
              size?: 'large' | 'medium' | 'small'
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
              shape?: 'rectangular' | 'pill' | 'circle' | 'square'
              width?: number
              logo_alignment?: 'left' | 'center'
            }
          ) => void
        }
      }
    }
  }
}

interface GoogleSignInButtonProps {
  onCredential: (credential: string) => void
  onUnavailable?: () => void
  disabled?: boolean
}

export function GoogleSignInButton({ onCredential, disabled }: GoogleSignInButtonProps) {
  const buttonHostRef = useRef<HTMLDivElement | null>(null)
  const callbackRef = useRef(onCredential)
  const [clientId, setClientId] = useState<string | null>(null)
  const [scriptReady, setScriptReady] = useState<boolean>(
    Boolean(window.google?.accounts?.id)
  )

  callbackRef.current = onCredential

  useEffect(() => {
    let active = true
    authApi
      .googleConfig()
      .then((cfg) => {
        if (active && cfg.enabled && cfg.clientId) {
          setClientId(cfg.clientId)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!clientId) return
    if (window.google?.accounts?.id) {
      setScriptReady(true)
      return
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="accounts.google.com/gsi/client"]'
    )
    if (!existing) {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = () => setScriptReady(true)
      document.head.appendChild(script)
    }

    const poll = window.setInterval(() => {
      if (window.google?.accounts?.id) {
        setScriptReady(true)
        window.clearInterval(poll)
      }
    }, 120)
    const timeout = window.setTimeout(() => window.clearInterval(poll), 8000)

    return () => {
      window.clearInterval(poll)
      window.clearTimeout(timeout)
    }
  }, [clientId])

  useEffect(() => {
    if (!clientId || !scriptReady || !buttonHostRef.current) return
    const gsi = window.google?.accounts?.id
    if (!gsi) return

    buttonHostRef.current.innerHTML = ''
    gsi.initialize({
      client_id: clientId,
      callback: (resp) => {
        if (resp.credential) {
          callbackRef.current(resp.credential)
        }
      },
      auto_select: false,
    })

    const targetWidth = Math.min(360, Math.max(240, buttonHostRef.current.clientWidth || 340))
    gsi.renderButton(buttonHostRef.current, {
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'pill',
      width: targetWidth,
      logo_alignment: 'left',
    })
  }, [clientId, scriptReady])

  if (!clientId) return null

  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : undefined}>
      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-surface-subtle" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-navy-muted">
          or
        </span>
        <span className="h-px flex-1 bg-surface-subtle" />
      </div>

      <div
        ref={buttonHostRef}
        className="flex min-h-[44px] w-full items-center justify-center"
        aria-label="Sign in with Google"
      />
    </div>
  )
}
