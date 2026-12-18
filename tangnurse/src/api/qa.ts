import type { AskResponse } from '../types'

/**
 * AI 慢病问答服务客户端。
 * 认证走 JWT：登录后 token 存 localStorage，后续请求带 Authorization: Bearer。
 * 用户身份由服务端令牌决定，前端不再自报 X-User-Id。
 */
const API_BASE = import.meta.env.VITE_QA_API_BASE?.trim() || 'http://localhost:8081'
const API_ROOT = `${API_BASE.replace(/\/$/, '')}/api/v1/ai/qa`
const AUTH_ROOT = `${API_BASE.replace(/\/$/, '')}/api/v1/auth`
const TOKEN_KEY = 'tangnurse.auth.token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function hasToken(): boolean {
  return !!getToken()
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

function headers(): HeadersInit {
  const result: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) result['Authorization'] = `Bearer ${token}`
  return result
}

export class QaUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'QaUnavailableError'
  }
}

export class QaUnauthorizedError extends Error {
  constructor(message = 'unauthorized') {
    super(message)
    this.name = 'QaUnauthorizedError'
  }
}

export interface LoginResult {
  token: string
  userId: number
  username: string
  expiresIn: number
}

export async function login(username: string, password: string): Promise<LoginResult> {
  let res: Response
  try {
    res = await fetch(`${AUTH_ROOT}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
  } catch {
    throw new QaUnavailableError('network')
  }
  if (res.status === 401) throw new QaUnauthorizedError('bad-credentials')
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = (await res.json()) as LoginResult
  localStorage.setItem(TOKEN_KEY, data.token)
  return data
}

function handleUnauthorized(res: Response): void {
  if (res.status === 401) {
    clearToken()
    throw new QaUnauthorizedError('session-expired')
  }
}

/**
 * 流式问答（SSE）。
 * 后端先发若干个 { type:'delta', text } 分片，最后发 { type:'done', payload:AskResponse }。
 * onDelta 每片回调一次用于打字机效果，Promise resolve 完整响应。
 */
export async function askStream(
  question: string,
  sessionId: number | null,
  onDelta: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<AskResponse> {
  let res: Response
  try {
    res = await fetch(`${API_ROOT}/ask`, {
      method: 'POST',
      headers: headers(),
      signal,
      body: JSON.stringify({
        sessionId,
        question,
        withProfile: true,
        stream: true,
      }),
    })
  } catch {
    throw new QaUnavailableError('network')
  }

  handleUnauthorized(res)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (!res.body) throw new QaUnavailableError('no-body')

  const reader = res.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let final: AskResponse | null = null

  const handleEvent = (raw: string) => {
    const line = raw.trim()
    if (!line.startsWith('data:')) return
    let payload: { type?: string; text?: string; payload?: AskResponse }
    try {
      payload = JSON.parse(line.slice(5).trim())
    } catch {
      return
    }
    if (payload.type === 'delta' && typeof payload.text === 'string') {
      onDelta(payload.text)
    } else if (payload.type === 'done' && payload.payload) {
      final = payload.payload
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      let sep: number
      while ((sep = buffer.indexOf('\n\n')) !== -1) {
        handleEvent(buffer.slice(0, sep))
        buffer = buffer.slice(sep + 2)
      }
    }
    if (buffer.trim()) handleEvent(buffer)
  } finally {
    reader.releaseLock?.()
  }

  if (final) return final
  throw new QaUnavailableError('no-done-event')
}

/** 非流式问答（备用 / 排查用） */
export async function askJson(question: string, sessionId: number | null): Promise<AskResponse> {
  let res: Response
  try {
    res = await fetch(`${API_ROOT}/ask`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ sessionId, question, withProfile: true, stream: false }),
    })
  } catch {
    throw new QaUnavailableError('network')
  }
  handleUnauthorized(res)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return (await res.json()) as AskResponse
}

export async function feedback(messageId: number, score: 1 | -1 | 0, comment = ''): Promise<boolean> {
  const res = await fetch(`${API_ROOT}/feedback`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ messageId, score, comment }),
  })
  handleUnauthorized(res)
  return res.ok
}
