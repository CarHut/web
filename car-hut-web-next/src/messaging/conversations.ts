/*
 * The logged-in user's conversations (last message of each), shared by the chat list
 * and the unread badge, plus "last seen" times kept in localStorage per user.
 * A conversation is unread when its last message came from the other user after
 * the user last opened that conversation.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { chatApi } from '../api/endpoints'
import type { ChatMessage } from '../api/types'
import { chatSocket } from './chatSocket'

export type ConversationsState =
  | { status: 'idle' | 'loading'; conversations: ChatMessage[] }
  | { status: 'ready'; conversations: ChatMessage[] }
  | { status: 'error'; conversations: ChatMessage[] }

let state: ConversationsState = { status: 'idle', conversations: [] }
let loadedFor: string | null = null
let inFlight: Promise<void> | null = null
const listeners = new Set<() => void>()

const set = (next: ConversationsState) => {
  state = next
  listeners.forEach((l) => l())
}

const seenKey = (userId: string) => `carhut.chatSeen.${userId}`

const readSeen = (userId: string): Record<string, number> => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(seenKey(userId)) ?? '{}')
    return value && typeof value === 'object' ? (value as Record<string, number>) : {}
  } catch {
    return {}
  }
}

let seenVersion = 0

export const messageTime = (message: ChatMessage): number => {
  const t = new Date(message.date).getTime()
  return Number.isNaN(t) ? 0 : t
}

/** The other participant of a message, seen from `myId`. */
export const otherUserOf = (message: ChatMessage, myId: string): string =>
  String(message.senderId) === String(myId) ? message.recipientId : message.senderId

export const conversations = {
  get: () => state,

  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Loads the conversations (again); concurrent calls share one request. */
  refresh: (userId: string): Promise<void> => {
    if (loadedFor !== userId) {
      loadedFor = userId
      set({ status: 'loading', conversations: [] })
    } else if (state.status === 'idle' || state.status === 'error') {
      set({ status: 'loading', conversations: state.conversations })
    }
    inFlight ??= chatApi
      .conversations()
      .then(
        (list) => {
          if (loadedFor === userId) {
            const sorted = [...(Array.isArray(list) ? list : [])].sort((a, b) => messageTime(b) - messageTime(a))
            set({ status: 'ready', conversations: sorted })
          }
        },
        () => {
          if (loadedFor === userId) {
            set({ status: 'error', conversations: state.conversations })
          }
        },
      )
      .finally(() => {
        inFlight = null
      })
    return inFlight
  },

  /** Marks a conversation as read up to `time` (default now). */
  markSeen: (userId: string, otherUserId: string, time = Date.now()) => {
    const seen = readSeen(userId)
    if ((seen[otherUserId] ?? 0) >= time) {
      return
    }
    seen[otherUserId] = time
    localStorage.setItem(seenKey(userId), JSON.stringify(seen))
    seenVersion++
    listeners.forEach((l) => l())
  },

  isUnread: (userId: string, message: ChatMessage): boolean => {
    if (String(message.senderId) === String(userId)) {
      return false
    }
    return messageTime(message) > (readSeen(userId)[message.senderId] ?? 0)
  },

  clear: () => {
    loadedFor = null
    set({ status: 'idle', conversations: [] })
  },
}

/** Conversations of `userId`, loaded on mount and reloaded when a chat message arrives. */
export function useConversations(userId: string | null) {
  const current = useSyncExternalStore(conversations.subscribe, conversations.get)
  // Re-render when "seen" times change.
  useSyncExternalStore(conversations.subscribe, () => seenVersion)

  useEffect(() => {
    if (!userId) {
      conversations.clear()
      return
    }
    void conversations.refresh(userId)
    return chatSocket.onMessage(() => void conversations.refresh(userId))
  }, [userId])

  const unreadCount = userId ? current.conversations.filter((m) => conversations.isUnread(userId, m)).length : 0
  return { ...current, unreadCount, reload: () => userId && conversations.refresh(userId) }
}
