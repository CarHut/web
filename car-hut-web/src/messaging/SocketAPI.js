import Constants from "../constants/Constants";
import apiClient from "../api/apiClient";

// One chat connection per browser tab; pages call connectToSocket freely.
let currentSocket = null;

const refreshChats = async (eventName) => {
    try {
        const newestChats = await SocketAPI.fetchChats();
        localStorage.setItem('chats', JSON.stringify(newestChats));
        window.dispatchEvent(new Event(eventName));
    } catch (error) {
        console.log(`[SocketAPI] - Cannot fetch chats. ${error}`);
    }
};

const SocketAPI = {
    /**
     * Opens (or reuses) the chat WebSocket ws(s)://<host>/api/chat/ws?token=<jwt>.
     * The server identifies the sender by the token. Returns null when nobody is logged in.
     */
    connectToSocket: () => {
        const token = localStorage.getItem('token');
        if (!token) {
            return null;
        }
        if (currentSocket !== null
            && (currentSocket.readyState === WebSocket.OPEN || currentSocket.readyState === WebSocket.CONNECTING)
            && currentSocket.carhutToken === token) {
            return currentSocket;
        }
        if (currentSocket !== null) {
            try { currentSocket.close(); } catch (e) { /* ignore */ }
        }

        const socket = new WebSocket(`${Constants.socketAddress}?token=${encodeURIComponent(token)}`);
        socket.carhutToken = token;

        socket.onopen = async () => {
            console.log('Connected to websocket server.');
            await refreshChats('storage');
        };

        socket.onclose = () => {
            console.log('Disconnected from WebSocket server.');
            if (currentSocket === socket) {
                currentSocket = null;
            }
        };

        socket.onerror = () => {
            console.log('Socket error.');
        };

        socket.onmessage = () => {
            // The server stores the message before it answers; give it a moment, then reload the chats.
            setTimeout(async () => {
                console.log('Socket listener: new message.');
                await refreshChats('chats');
            }, 1000);
        };

        currentSocket = socket;
        return socket;
    },

    /** Sends a chat message; the sender is taken from the token by the server. Returns false when not connected. */
    sendMessage: (recipientUsername, content) => {
        const socket = SocketAPI.connectToSocket();
        if (socket === null || socket.readyState !== WebSocket.OPEN) {
            return false;
        }
        socket.send(JSON.stringify({ recipient: recipientUsername, content: content }));
        return true;
    },

    disconnect: () => {
        if (currentSocket !== null) {
            try { currentSocket.close(); } catch (e) { /* ignore */ }
            currentSocket = null;
        }
    },

    /** Last message of each conversation of the logged-in user, newest first (Message: id, senderId, recipientId, message, date, delivered). */
    fetchChats: async () => apiClient.get('/chat/conversations'),

    /** Latest messages with another user (newest first), at most 50. */
    fetchMessagesWithUser: async (otherUserId) =>
        apiClient.get(`/chat/conversations/${encodeURIComponent(otherUserId)}/messages`, { query: { limit: 50 } })
};

export default SocketAPI;
