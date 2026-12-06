import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { chatApi, sellerDisplayName, usersApi } from '../../api/endpoints'
import type { ChatMessage } from '../../api/types'
import { session } from '../../auth/session'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { chatSocket } from '../../messaging/chatSocket'
import { conversations, messageTime, otherUserOf, useConversations } from '../../messaging/conversations'
import { paths } from '../../routes/paths'
import { formatChatTime } from '../../utils/chatTime'
import { Notice } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { secondaryButton } from './styles'

interface PendingMessage {
  key: string
  message: string
  time: number
  failed: boolean
  /** No confirmation yet, but long enough ago to show it as sent. */
  settled?: boolean
}

// The server stores a message before it forwards it; reload a moment after sending.
const RELOAD_AFTER_SEND_MS = 1200
const MAX_LENGTH = 2000
// After this, an unconfirmed message is shown as sent (the socket accepted it).
const SENDING_LABEL_MS = 8000

/**
 * Finds the other user's id and username from the query (?userId=, ?username=):
 * a username alone is matched against the partners of the existing conversations.
 */
function useChatPartner(myId: string) {
  const [params] = useSearchParams()
  const userIdParam = params.get('userId')?.trim() || null
  const usernameParam = params.get('username')?.trim() || null
  const list = useConversations(myId)
  const partnerIds = [...new Set(list.conversations.map((m) => otherUserOf(m, myId)))]

  const byId = useAsync(() => usersApi.getPublic(userIdParam), userIdParam ? `user:${userIdParam}` : null)
  const byName = useAsync(
    async () => {
      for (const id of partnerIds) {
        const user = await usersApi.getPublic(id)
        if (user && user.username === usernameParam) {
          return user
        }
      }
      return null
    },
    !userIdParam && usernameParam && list.status === 'ready' ? `user-by-name:${usernameParam}:${partnerIds.join(',')}` : null,
  )

  const user = userIdParam ? (byId.status === 'success' ? byId.data : null) : byName.status === 'success' ? byName.data : null
  const resolving = userIdParam ? byId.status === 'loading' : Boolean(usernameParam) && byName.status !== 'success' && list.status !== 'error'

  return {
    userId: userIdParam ?? user?.id ?? null,
    username: usernameParam ?? user?.username ?? null,
    name: sellerDisplayName(user) ?? usernameParam ?? (userIdParam ? `User ${userIdParam.slice(0, 8)}` : null),
    resolving,
    missing: !userIdParam && !usernameParam,
    refreshConversations: () => conversations.refresh(myId),
  }
}

function ConnectionStatus() {
  const status = useSyncExternalStore(chatSocket.onStatus, chatSocket.status)
  if (status === 'open') {
    return null
  }
  const reconnect = () => {
    const token = session.getToken()
    if (token) {
      chatSocket.connect(token)
    }
  }
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border bg-bg/60 px-4 py-2 text-xs text-muted" role="status">
      <span className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${status === 'connecting' ? 'animate-pulse bg-accent' : 'bg-red-400'}`} aria-hidden="true" />
        {status === 'connecting' ? 'Connecting to chat…' : 'Chat is offline. New messages will not arrive.'}
      </span>
      {status === 'closed' && (
        <button type="button" onClick={reconnect} className="min-h-9 font-semibold text-accent hover:underline">
          Reconnect
        </button>
      )}
    </div>
  )
}

function Bubble({ mine, text, time, state }: { mine: boolean; text: string; time: string; state?: 'sending' | 'failed' }) {
  return (
    <li className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] sm:max-w-[70%]`}>
        <p
          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm leading-relaxed ${
            mine ? 'rounded-br-md bg-accent text-accent-on' : 'rounded-bl-md bg-surface text-text ring-1 ring-border'
          } ${state === 'sending' ? 'opacity-70' : ''} ${state === 'failed' ? 'ring-2 ring-red-400' : ''}`}
        >
          {text}
        </p>
        <p className={`mt-1 text-[11px] text-muted ${mine ? 'text-right' : ''}`}>
          {state === 'sending' ? 'Sending…' : state === 'failed' ? 'Not sent' : time}
        </p>
      </div>
    </li>
  )
}

function Conversation() {
  const { user } = useAuth()
  const myId = user?.id ?? ''
  const partner = useChatPartner(myId)
  const [version, setVersion] = useState(0)
  const messages = useAsync(
    () => chatApi.messagesWith(partner.userId ?? ''),
    partner.userId ? `messages:${partner.userId}:${version}` : null,
  )
  const [lastMessages, setLastMessages] = useState<ChatMessage[]>([])
  const [pending, setPending] = useState<PendingMessage[]>([])
  const [text, setText] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  // Keep showing the previous messages while reloading.
  if (messages.status === 'success' && messages.data !== lastMessages) {
    setLastMessages(messages.data)
  }

  // Reload when a message arrives.
  useEffect(() => chatSocket.onMessage(() => setVersion((v) => v + 1)), [])

  const loaded = [...lastMessages].sort((a, b) => messageTime(a) - messageTime(b))

  // Pending messages are hidden once the server has them.
  const shownPending = pending.filter(
    (p) =>
      p.failed ||
      !lastMessages.some((m) => String(m.senderId) === String(myId) && m.message === p.message && messageTime(m) >= p.time - 60_000),
  )

  // Opening the conversation marks it read.
  const newest = loaded.length > 0 ? messageTime(loaded[loaded.length - 1]) : 0
  useEffect(() => {
    if (myId && partner.userId) {
      conversations.markSeen(myId, partner.userId, Math.max(Date.now(), newest))
    }
  }, [myId, partner.userId, newest])

  // Auto-scroll: follow new messages while the user is at the bottom.
  const count = loaded.length + shownPending.length
  useLayoutEffect(() => {
    const el = scroller.current
    if (el && stickToBottom.current) {
      el.scrollTop = el.scrollHeight
    }
  }, [count])

  const onScroll = () => {
    const el = scroller.current
    if (el) {
      stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    }
  }

  const isSelf = Boolean(partner.username && user && partner.username === user.username)
  const canSend = Boolean(partner.username) && !isSelf

  const send = (event?: FormEvent) => {
    event?.preventDefault()
    const content = text.trim()
    if (!content || !partner.username || !canSend) {
      return
    }
    const ok = chatSocket.send(partner.username, content)
    const item: PendingMessage = { key: `${Date.now()}-${Math.random()}`, message: content, time: Date.now(), failed: !ok }
    stickToBottom.current = true
    setPending((list) => [...list, item])
    if (!ok) {
      setSendError('Message not sent: the chat is not connected. Reconnect and try again.')
      return
    }
    setSendError(null)
    setText('')
    window.setTimeout(() => {
      setVersion((v) => v + 1)
      void partner.refreshConversations()
    }, RELOAD_AFTER_SEND_MS)
    window.setTimeout(() => setPending((list) => list.map((p) => (p.key === item.key ? { ...p, settled: true } : p))), SENDING_LABEL_MS)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const back = (
    <Link to={paths.userProfile.chats} className={secondaryButton}>
      ← All chats
    </Link>
  )

  if (partner.missing) {
    return (
      <>
        <SectionHeader title="Chat" actions={back} />
        <Notice>Pick a conversation from your chats, or message a seller from a car offer.</Notice>
      </>
    )
  }

  // No user id yet means a new conversation: nothing to load.
  const loadingMessages = partner.resolving || (partner.userId !== null && messages.status === 'loading' && lastMessages.length === 0)

  return (
    <>
      <SectionHeader title={partner.name ? `Chat with ${partner.name}` : 'Chat'} description={partner.username ? `@${partner.username}` : undefined} actions={back} />
      <div className="flex h-[min(70vh,640px)] min-h-[420px] flex-col overflow-hidden rounded-xl border border-border bg-bg">
        <ConnectionStatus />
        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-y-auto px-3 py-4 sm:px-5" aria-live="polite" aria-label="Messages">
          {loadingMessages ? (
            <div className="space-y-3" aria-label="Loading messages">
              <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-border/50" />
              <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-border/50" />
              <div className="h-10 w-3/5 animate-pulse rounded-2xl bg-border/50" />
            </div>
          ) : partner.userId !== null && messages.status === 'error' && lastMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm text-muted">
              Cannot load the messages.
              <button type="button" onClick={messages.reload} className={secondaryButton}>
                Try again
              </button>
            </div>
          ) : loaded.length === 0 && shownPending.length === 0 ? (
            <p className="flex h-full items-center justify-center px-6 text-center text-sm text-muted">
              {canSend ? 'No messages yet. Say hello!' : 'No messages yet.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {loaded.map((m, i) => (
                <Bubble key={m.id && m.id !== 'null' ? m.id : `m-${i}`} mine={String(m.senderId) === String(myId)} text={m.message} time={formatChatTime(m.date)} />
              ))}
              {shownPending.map((p) => (
                <Bubble
                  key={p.key}
                  mine
                  text={p.message}
                  time={formatChatTime(new Date(p.time).toISOString())}
                  state={p.failed ? 'failed' : p.settled ? undefined : 'sending'}
                />
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={send} className="border-t border-border bg-surface p-3">
          {sendError && <Notice tone="error" className="mb-2">{sendError}</Notice>}
          {isSelf && <Notice className="mb-2">You cannot send messages to yourself.</Notice>}
          {!partner.username && !partner.resolving && (
            <Notice className="mb-2">Replying is not possible here because this user’s name is unknown.</Notice>
          )}
          <div className="flex items-end gap-2">
            <label htmlFor="chat-message" className="sr-only">
              Message
            </label>
            <textarea
              id="chat-message"
              rows={1}
              value={text}
              maxLength={MAX_LENGTH}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={!canSend}
              placeholder={canSend ? 'Write a message…' : 'Messaging is not available'}
              className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-text placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!canSend || !text.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-on transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <p className="mt-1 hidden text-[11px] text-muted sm:block">Enter to send, Shift+Enter for a new line.</p>
        </form>
      </div>
    </>
  )
}

/** /userProfile/chats/with?userId=&username=: one conversation over the chat socket (port of ChatInterface). */
export function ChatConversation() {
  // A new partner starts with fresh state (messages, drafts, pending sends).
  const { search } = useLocation()
  return <Conversation key={search} />
}
