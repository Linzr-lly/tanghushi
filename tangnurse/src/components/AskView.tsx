import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Bot,
  ChevronRight,
  LogIn,
  MessageCircle,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  User,
} from 'lucide-react'
import type { AskResponse, ChatTurn } from '../types'
import { content } from '../content'
import {
  askStream,
  clearToken,
  feedback,
  hasToken,
  login,
  QaUnauthorizedError,
  QaUnavailableError,
} from '../api/qa'

interface Props {
  sessionId: number | null
  onSession: (id: number | null) => void
}

const t = content.ask
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

export default function AskView({ sessionId, onSession }: Props) {
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [feedbackMark, setFeedbackMark] = useState<Record<string, number>>({})
  const [authed, setAuthed] = useState(hasToken())
  const [loginUser, setLoginUser] = useState('demo')
  const [loginPwd, setLoginPwd] = useState('')
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    scrollToBottom()
  }, [turns])

  const scrollToNewest = () => {
    window.setTimeout(scrollToBottom, 30)
  }
  const scrollToBottom = () => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }

  const send = async (question: string) => {
    const q = question.trim()
    if (!q || busy) return
    setInput('')
    setOffline(false)
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text: q }
    const replyId = `a-${Date.now()}`
    setTurns((prev) => [
      ...prev,
      userTurn,
      { id: replyId, role: 'assistant', text: '', pending: true },
    ])
    setBusy(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const resp = await askStream(
        q,
        sessionId,
        (chunk) => {
          setTurns((prev) =>
            prev.map((t) => (t.id === replyId ? { ...t, text: t.text + chunk } : t)),
          )
        },
        controller.signal,
      )
      onSession(resp.sessionId)
      setTurns((prev) =>
        prev.map((t) =>
          t.id === replyId ? { ...t, text: resp.answer ?? '', resp, pending: false } : t,
        ),
      )
    } catch (err) {
      if (err instanceof QaUnauthorizedError) {
        setAuthed(false)
        setTurns([])
        onSession(null)
        return
      }
      const unavailable = err instanceof Error && err.name === 'QaUnavailableError'
      setTurns((prev) =>
        prev.map((t) =>
          t.id === replyId
            ? {
                ...t,
                text: unavailable ? content.ask.offline : content.ask.error,
                pending: false,
              }
            : t,
        ),
      )
      if (unavailable) setOffline(true)
    } finally {
      setBusy(false)
      abortRef.current = null
    }
  }

  const newSession = () => {
    abortRef.current?.abort()
    setTurns([])
    onSession(null)
    setOffline(false)
  }

  const sendFeedback = async (turn: ChatTurn, score: 1 | -1) => {
    if (!turn.resp) return
    await feedback(turn.resp.messageId, score)
    setFeedbackMark((prev) => ({ ...prev, [turn.id]: score }))
  }

  const doLogin = async (e: FormEvent) => {
    e.preventDefault()
    if (loginBusy) return
    setLoginBusy(true)
    setLoginError('')
    try {
      await login(loginUser.trim(), loginPwd)
      setLoginPwd('')
      setAuthed(true)
    } catch {
      setLoginError(t.login.error)
    } finally {
      setLoginBusy(false)
    }
  }

  const doLogout = () => {
    abortRef.current?.abort()
    clearToken()
    setTurns([])
    onSession(null)
    setAuthed(false)
  }

  if (!authed) {
    return (
      <div className="space-y-5">
        <header>
          <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">
            {t.login.title}
          </h1>
          <p className="mt-1 text-[13px] text-ink/55">{t.login.desc}</p>
        </header>
        <form
          onSubmit={doLogin}
          className="max-w-md space-y-4 rounded-card border border-oat bg-white px-6 py-7"
        >
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-herb/10 text-herb">
            <LogIn size={22} />
          </span>
          <label className="block">
            <span className="text-[12px] text-ink/55">{t.login.username}</span>
            <input
              value={loginUser}
              onChange={(e) => setLoginUser(e.target.value)}
              autoComplete="username"
              className="mt-1 w-full rounded-xl border border-oat bg-linen px-3.5 py-2.5 text-[13px] outline-none focus:border-herb/40"
            />
          </label>
          <label className="block">
            <span className="text-[12px] text-ink/55">{t.login.password}</span>
            <input
              type="password"
              value={loginPwd}
              onChange={(e) => setLoginPwd(e.target.value)}
              autoComplete="current-password"
              className="mt-1 w-full rounded-xl border border-oat bg-linen px-3.5 py-2.5 text-[13px] outline-none focus:border-herb/40"
            />
          </label>
          {loginError && <p className="text-[12px] text-tomato">{loginError}</p>}
          <button
            type="submit"
            disabled={loginBusy || !loginUser.trim() || !loginPwd}
            className="w-full rounded-xl bg-herb py-2.5 text-[13px] text-white transition-colors hover:bg-herb/90 disabled:opacity-40"
          >
            {loginBusy ? t.login.submitting : t.login.submit}
          </button>
          <p className="text-center text-[11px] text-ink/40">{t.login.hint}</p>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold leading-tight md:text-[28px]">
            {content.ask.title}
          </h1>
          <p className="mt-1 text-[13px] text-ink/55">{content.ask.subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={newSession}
            className="rounded-full border border-oat px-3 py-1.5 text-[11.5px] text-ink/55 transition-colors hover:bg-oat/40"
          >
            {content.ask.clear}
          </button>
          <button
            onClick={doLogout}
            className="rounded-full px-2 py-1.5 text-[11.5px] text-ink/40 transition-colors hover:text-tomato"
          >
            {content.ask.logout}
          </button>
        </div>
      </header>

      {offline && (
        <div className="flex items-center gap-2 rounded-card border border-tomato/25 bg-tomato/[0.06] px-4 py-3 text-[12px] text-tomato">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-tomato" />
          {content.ask.offline}
        </div>
      )}

      <div className="flex min-h-[320px] flex-col gap-4 rounded-card border border-oat bg-white px-4 py-5 md:px-6">
        <div ref={scrollRef} className="max-h-[52vh] min-h-[220px] flex-1 space-y-4 overflow-y-auto pr-1">
          {turns.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-herb/10 text-herb">
                <MessageCircle size={22} />
              </span>
              <div>
                <p className="text-[13.5px] font-medium">有什么想问的？</p>
                <p className="mt-1 text-[11.5px] text-ink/45">基于院内知识库，回答有据可查</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {t.suggested.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border border-oat bg-linen px-3 py-1.5 text-[11.5px] text-ink/60 transition-colors hover:border-herb/30 hover:text-herb"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn) =>
            turn.role === 'user' ? (
              <div key={turn.id} className="flex justify-end gap-2.5">
                <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-herb px-4 py-2.5 text-[13px] leading-relaxed text-white">
                  {turn.text}
                </div>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-oat/60 text-ink/50">
                  <User size={14} />
                </span>
              </div>
            ) : (
              <div key={turn.id} className="flex justify-start gap-2.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-herb/10 text-herb">
                  <Bot size={14} />
                </span>
                <div className="max-w-[86%] space-y-2.5">
                  <div className="rounded-2xl rounded-bl-sm bg-linen px-4 py-3 text-[13px] leading-[1.75] text-ink/85">
                    {turn.text || (turn.pending && <span className="text-ink/40">{t.sending}</span>)}
                    {turn.pending && turn.text && (
                      <span className="ml-0.5 inline-block h-3.5 w-1 animate-pulse bg-herb/60 align-middle" />
                    )}
                  </div>

                  {turn.resp && <AnswerMeta resp={turn.resp} />}

                  {turn.resp && (
                    <div className="flex items-center gap-2 pl-1">
                      <button
                        onClick={() => sendFeedback(turn, 1)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] transition-colors ${
                          feedbackMark[turn.id] === 1
                            ? 'bg-herb/15 text-herb'
                            : 'text-ink/40 hover:text-herb'
                        }`}
                      >
                        <ThumbsUp size={12} /> {t.like}
                      </button>
                      <button
                        onClick={() => sendFeedback(turn, -1)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] transition-colors ${
                          feedbackMark[turn.id] === -1
                            ? 'bg-tomato/15 text-tomato'
                            : 'text-ink/40 hover:text-tomato'
                        }`}
                      >
                        <ThumbsDown size={12} /> {t.dislike}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ),
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
          className="flex items-center gap-2 border-t border-oat pt-4"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.placeholder}
            disabled={busy}
            className="min-w-0 flex-1 rounded-full border border-oat bg-linen px-4 py-2.5 text-[13px] outline-none transition-colors placeholder:text-ink/35 focus:border-herb/40 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-herb text-white transition-colors hover:bg-herb/90 disabled:opacity-40"
          >
            <SendIcon busy={busy} />
          </button>
        </form>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-center text-[10.5px] text-ink/35">
        <ShieldIcon />
        {t.disclaimer}
      </p>
    </div>
  )
}

function AnswerMeta({ resp }: { resp: AskResponse }) {
  const pct = Math.round(resp.confidenceScore * 100)
  return (
    <div className="space-y-2 pl-1">
      <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
        <span className="rounded-full bg-herb/10 px-2 py-0.5 font-medium text-herb">
          {t_mode(resp.answerMode)}
        </span>
        <span className="inline-flex items-center gap-1 text-ink/45">
          <ShieldIcon /> {t.confidence} {pct}%
        </span>
        <span className="h-1 w-16 overflow-hidden rounded-full bg-oat/70">
          <span
            className={`block h-full rounded-full ${pct >= 45 ? 'bg-herb' : 'bg-amber-500'}`}
            style={{ width: `${pct}%` }}
          />
        </span>
        {resp.degraded && (
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-700">
            {t.degraded}
          </span>
        )}
      </div>

      {resp.riskTip && (
        <div className="flex items-start gap-2 rounded-slot border border-tomato/20 bg-tomato/[0.05] px-3 py-2 text-[11px] leading-relaxed text-tomato">
          <AlertIcon />
          <span>
            <b>{t.riskTitle}：</b>
            {resp.riskTip}
          </span>
        </div>
      )}

      {resp.citeList.length > 0 ? (
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center gap-1 text-[10.5px] text-ink/45 hover:text-ink/70">
            <CiteIcon /> {t.cited}（{resp.citeList.length}）
            <ChevronIcon />
          </summary>
          <ul className="mt-1.5 space-y-1">
            {resp.citeList.map((c) => (
              <li
                key={`${c.docId}-${c.chunkId}`}
                className="flex items-center justify-between rounded-slot bg-linen px-3 py-1.5 text-[10.5px]"
              >
                <span className="min-w-0 truncate text-ink/65">
                  {c.chapter ? `${c.chapter} · ` : ''}文档 {c.docId}
                  {c.chunkNo != null ? ` · 第 ${c.chunkNo} 段` : ''}
                </span>
                <span className="ml-2 shrink-0 font-mono text-ink/40">
                  {c.score.toFixed(3)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="text-[10.5px] text-ink/35">{t.noCite}</p>
      )}
    </div>
  )
}

/* --- 小图标 / 文案助手（保持组件内自洽，不额外引入依赖） --- */
function t_mode(mode: AskResponse['answerMode']) {
  return content.ask.mode[mode] ?? mode
}

function SendIcon({ busy }: { busy: boolean }) {
  return busy ? (
    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22 11 13 2 9l20-7z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  )
}

function AlertIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
}

function CiteIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-open:rotate-180">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}
