import { Link } from 'react-router-dom'
import { sellerDisplayName, usersApi } from '../../api/endpoints'
import type { ChatMessage } from '../../api/types'
import { useAuth } from '../../auth/useAuth'
import { useAsync } from '../../hooks/useAsync'
import { conversations, otherUserOf, useConversations } from '../../messaging/conversations'
import { paths } from '../../routes/paths'
import { formatChatTime } from '../../utils/chatTime'
import { EmptyState } from '../ui/Notice'
import { SectionHeader } from './SectionHeader'
import { primaryLinkButton, secondaryButton } from './styles'

function ConversationRow({ message, myId }: { message: ChatMessage; myId: string }) {
  const otherId = otherUserOf(message, myId)
  const other = useAsync(() => usersApi.getPublic(otherId), `user:${otherId}`)
  const otherUser = other.status === 'success' ? other.data : null
  const name = sellerDisplayName(otherUser) ?? (other.status === 'loading' ? '…' : `User ${otherId.slice(0, 8)}`)
  const unread = conversations.isUnread(myId, message)
  const fromMe = String(message.senderId) === String(myId)
  const query = new URLSearchParams({ userId: otherId })
  if (otherUser?.username) {
    query.set('username', otherUser.username)
  }

  return (
    <Link
      to={`${paths.userProfile.chatWith}?${query.toString()}`}
      className={`flex items-center gap-3 rounded-xl border p-3 transition sm:p-4 ${
        unread ? 'border-accent/50 bg-accent/5 hover:border-accent' : 'border-border bg-surface hover:border-muted'
      }`}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/15 font-bold text-accent" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate ${unread ? 'font-bold' : 'font-semibold'}`}>{name}</span>
          <span className={`shrink-0 text-xs ${unread ? 'font-semibold text-accent' : 'text-muted'}`}>{formatChatTime(message.date)}</span>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={`truncate text-sm ${unread ? 'text-text' : 'text-muted'}`}>
            {fromMe && <span className="text-muted">You: </span>}
            {message.message}
          </span>
          {unread && (
            <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-accent">
              <span className="sr-only">Unread</span>
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}

/** Conversation list (port of Chats). */
export function ChatsSection() {
  const { user } = useAuth()
  const list = useConversations(user?.id ?? null)

  return (
    <>
      <SectionHeader
        title="Chats"
        description={list.unreadCount > 0 ? `${list.unreadCount} unread conversation${list.unreadCount === 1 ? '' : 's'}` : 'Your conversations with buyers and sellers.'}
      />
      {(list.status === 'loading' || list.status === 'idle') && (
        <div className="space-y-3" aria-label="Loading chats">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[74px] animate-pulse rounded-xl bg-border/50" />
          ))}
        </div>
      )}
      {list.status === 'error' && list.conversations.length === 0 && (
        <EmptyState
          title="Cannot load your chats"
          text="Please try again in a moment."
          action={
            <button type="button" onClick={() => void list.reload()} className={secondaryButton}>
              Try again
            </button>
          }
        />
      )}
      {list.status === 'ready' && list.conversations.length === 0 && (
        <EmptyState
          title="No conversations yet"
          text="Message a seller from any car offer and the conversation appears here."
          action={
            <Link to={paths.searchList} className={primaryLinkButton}>
              Browse cars
            </Link>
          }
        />
      )}
      {user && list.conversations.length > 0 && (
        <ul className="space-y-2">
          {list.conversations.map((message) => (
            <li key={`${message.senderId}-${message.recipientId}-${message.id}`}>
              <ConversationRow message={message} myId={user.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
