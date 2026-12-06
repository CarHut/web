/*
 * The chat WebSocket: ws(s)://<host>/api/chat/ws?token=<jwt>.
 * One connection per tab. Listeners are told when a new message arrives so the
 * chat views can reload (replaces the old window "chats" event).
 */
import { CHAT_SOCKET_URL } from '../config/env'
import type { OutgoingChatMessage } from '../api/types'

type MessageListener = () => void
export type SocketStatus = 'connecting' | 'open' | 'closed'
type StatusListener = (status: SocketStatus) => void

let socket: WebSocket | null = null
let socketToken: string | null = null
const listeners = new Set<MessageListener>()
const statusListeners = new Set<StatusListener>()

const currentStatus = (): SocketStatus =>
  !socket ? 'closed' : socket.readyState === WebSocket.OPEN ? 'open' : socket.readyState === WebSocket.CONNECTING ? 'connecting' : 'closed'

const notifyStatus = () => {
  const status = currentStatus()
  statusListeners.forEach((listener) => listener(status))
}

// The server stores a message before it answers; give it a moment before listeners reload.
const RELOAD_DELAY_MS = 1000

export const chatSocket = {
  connect: (token: string): WebSocket => {
    if (
      socket &&
      socketToken === token &&
      (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
    ) {
      return socket
    }
    chatSocket.disconnect()

    const next = new WebSocket(`${CHAT_SOCKET_URL}?token=${encodeURIComponent(token)}`)
    next.onmessage = () => {
      setTimeout(() => listeners.forEach((listener) => listener()), RELOAD_DELAY_MS)
    }
    next.onopen = notifyStatus
    next.onclose = () => {
      if (socket === next) {
        socket = null
        socketToken = null
        notifyStatus()
      }
    }
    socket = next
    socketToken = token
    notifyStatus()
    return next
  },

  disconnect: () => {
    if (socket) {
      socket.onclose = null
      socket.close()
      socket = null
      socketToken = null
      notifyStatus()
    }
  },

  /** Sends a message (the sender is the token's user); false when not connected. */
  send: (recipientUsername: string, content: string): boolean => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false
    }
    const payload: OutgoingChatMessage = { recipient: recipientUsername, content }
    socket.send(JSON.stringify(payload))
    return true
  },

  status: currentStatus,

  /** Called when the connection opens or closes. */
  onStatus: (listener: StatusListener): (() => void) => {
    statusListeners.add(listener)
    return () => statusListeners.delete(listener)
  },

  /** Called (after a short delay) whenever a chat message arrives. */
  onMessage: (listener: MessageListener): (() => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
