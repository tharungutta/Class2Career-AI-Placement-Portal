export class ApiError extends Error {
  status: number
  fieldErrors?: Record<string, string>

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type UnauthorizedHandler = () => void
let onUnauthorizedCallback: UnauthorizedHandler | null = null

export function registerUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorizedCallback = handler
}

export function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[$()*+./?[\\\]^{}|]/g, '\\$&') + '=([^;]*)'))
  return match ? decodeURIComponent(match[1]) : null
}

export async function refreshCsrfToken(): Promise<string> {
  const res = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
  })
  if (!res.ok) {
    throw new ApiError(res.status, 'Unable to obtain CSRF security token')
  }
  const data = (await res.json()) as { token: string }
  return data.token
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRedirect?: boolean } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase()
  const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(method)

  const headers = new Headers(options.headers || {})
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  if (!isFormData && !headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json')
  }

  if (isStateChanging) {
    let csrfToken = getCookie('XSRF-TOKEN')
    if (!csrfToken) {
      csrfToken = await refreshCsrfToken()
    }
    headers.set('X-XSRF-TOKEN', csrfToken)
  }

  const response = await fetch(path, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 401 && !options.skipAuthRedirect) {
    onUnauthorizedCallback?.()
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await response.json() : await response.text()

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? String((payload as { message: string }).message)
        : `Request failed with status ${response.status}`
    const fieldErrors =
      typeof payload === 'object' && payload !== null && 'fieldErrors' in payload
        ? ((payload as { fieldErrors?: Record<string, string> }).fieldErrors ?? undefined)
        : undefined
    throw new ApiError(response.status, message, fieldErrors)
  }

  return payload as T
}
