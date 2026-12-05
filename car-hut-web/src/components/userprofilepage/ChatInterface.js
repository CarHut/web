import { useLocation } from 'react-router-dom';
import '../../css/userprofilepage/ChatInterface.css';
import { useEffect, useState } from 'react';
import SocketAPI from '../../messaging/SocketAPI';

/**
 * Conversation with one user: /userProfile/chats/with?userId=<otherUserId>[&username=<otherUsername>]
 *
 * Messages are loaded by the other user's id (GET /chat/conversations/{otherUserId}/messages).
 * Sending goes over the WebSocket, whose payload needs the recipient's username; the backend has no
 * endpoint to look up another user's username by id, so sending is only possible when the link carries it.
 */
function ChatInterface() {

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [loadError, setLoadError] = useState(false);
    const [sendError, setSendError] = useState(false);
    const loc = useLocation();
    const queryParams = new URLSearchParams(loc.search);
    const otherUserId = queryParams.get('userId');
    const otherUserUsername = queryParams.get('username');
    const myId = localStorage.getItem('userId');

    const otherUserLabel = otherUserUsername
        ? otherUserUsername
        : otherUserId ? `User ${String(otherUserId).substring(0, 8)}` : 'Unknown user';
    const canSend = Boolean(otherUserUsername);

    const fetchMessages = async () => {
        if (!otherUserId) {
            setMessages([]);
            return;
        }
        try {
            const response = await SocketAPI.fetchMessagesWithUser(otherUserId);
            setMessages(Array.isArray(response) ? response : []);
            setLoadError(false);
        } catch (error) {
            console.log(`[UserProfilePage][ChatInterface][fetchMessages][WARN] - Cannot fetch messages with userId=${otherUserId}. ${error}`);
            setMessages([]);
            setLoadError(true);
        }
    }

    useEffect(() => {
        SocketAPI.connectToSocket();
        fetchMessages();

        // SocketAPI fires "chats" after a new message arrived; reload this conversation then.
        const onNewMessage = () => fetchMessages();
        window.addEventListener("chats", onNewMessage);
        return () => {
            window.removeEventListener("chats", onNewMessage);
        };
    }, [otherUserId]);

    const handleMessageInput = (message) => {
        setMessage(message);
    }

    const sendMessage = () => {
        if (!canSend || message === null || message === undefined || message.length === 0) {
            return;
        }
        // Payload {recipient, content}; the server takes the sender from the token.
        if (!SocketAPI.sendMessage(otherUserUsername, message)) {
            setSendError(true);
            return;
        }
        setSendError(false);
        setMessages([
            {
                senderId: myId,
                recipientId: otherUserId,
                message: message,
                date: Date.now(),
                id: 'null',
                delivered: false
            },
            ...messages
        ]);
        setMessage('');
    }

    const renderMessages = () => {
        return messages.map((message, idx) => (
            String(myId) === String(message.senderId)
                ?   <div className='chat-interface-my-messages-side' key={idx} value={idx}>
                        <div className='chat-interface-my-message'>{message.message}</div>
                        <div className='chat-interface-delivered-time-text'>{new Date(message.date).toLocaleTimeString()}</div>
                    </div>
                :   <div className='chat-interface-other-messages-side' key={idx} value={idx}>
                        <div className='chat-interface-other-user-message'>{message.message}</div>
                        <div className='chat-interface-delivered-time-text'>{new Date(message.date).toLocaleTimeString()}</div>
                    </div>
        ));
    }

    return (
        <div className='chat-interface-wrapper'>
            <div className='profile-content-header'>Chat with <div style={{fontWeight: "bold"}}>{otherUserLabel}</div></div>
            <div className='chat-interface-content-wrapper'>
                <div className='chat-interface-upper-nav'>
                    {loadError ? 'Cannot load messages. Try again later.' : ''}
                    {!canSend ? ' Replying here is not available yet (the recipient\'s username is unknown).' : ''}
                    {sendError ? ' Message not sent: chat is not connected.' : ''}
                </div>
                <div className='chat-interface-main-body'>
                    <div className='chat-interface-box'>
                        {renderMessages()}
                    </div>
                </div>
                <div className="chat-interface-input-container">
                    <input type="text" value={message} disabled={!canSend} className="chat-interface-message-input" onChange={(e) => handleMessageInput(e.target.value)}/>
                    <div className="chat-interface-arrow-right-button" onClick={() => sendMessage()}/>
                </div>
            </div>
        </div>
    )
}

export default ChatInterface;
