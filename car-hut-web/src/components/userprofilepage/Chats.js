import '../../css/userprofilepage/Chats.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingCircle from '../maincomponents/LoadingCircle';
import SocketAPI from '../../messaging/SocketAPI';

/**
 * List of conversations (GET /chat/conversations: last message of each conversation, newest first).
 * Messages carry user ids only; the backend has no endpoint to look up another user's username,
 * so the other side is shown by a short id label.
 */
function Chats() {

    const [chats, setChats] = useState([]);
    const [loading, setLoading] = useState(false);
    const myId = localStorage.getItem('userId');

    const readChatsFromStorage = () => {
        try {
            const fetchedChats = JSON.parse(localStorage.getItem('chats'));
            setChats(Array.isArray(fetchedChats) ? fetchedChats : []);
        } catch (e) {
            setChats([]);
        }
    }

    const fetchChats = async () => {
        setLoading(true);
        try {
            const fetchedChats = await SocketAPI.fetchChats();
            localStorage.setItem('chats', JSON.stringify(fetchedChats));
            setChats(Array.isArray(fetchedChats) ? fetchedChats : []);
        } catch (error) {
            console.log(`[UserProfilePage][Chats][fetchChats][ERROR] - Cannot fetch chats. ${error}`);
            readChatsFromStorage();
        }
        setLoading(false);
    }

    useEffect(() => {
        SocketAPI.connectToSocket();
        fetchChats();

        // SocketAPI stores the newest chats and fires "chats" when a message arrives.
        const onChats = () => readChatsFromStorage();
        window.addEventListener("chats", onChats);
        return () => {
            window.removeEventListener("chats", onChats);
        };
    }, []);

    const renderChats = () => {
        return chats.map((chat, idx) => {
            const iAmSender = String(myId) === String(chat.senderId);
            const otherUserId = iAmSender ? chat.recipientId : chat.senderId;
            const otherUserLabel = `User ${String(otherUserId).substring(0, 8)}`;
            const date = new Date(chat.date).toUTCString();
            const role = iAmSender ? 'You' : otherUserLabel;
            const text = chat.message || '';

            return (
                <Link
                    className='chats-entity' id={idx} key={idx}
                    to={`/userProfile/chats/with?userId=${encodeURIComponent(otherUserId)}`}
                    style={{textDecoration: "none"}}
                >
                    <img className='chats-entity-img' src={require('../../images/userprofilepage/chats.png')}/>
                    <div className='chats-entity-text-wrapper'>
                        <div className='chats-username'>{otherUserLabel}</div>
                        <div className='chats-entity-content-wrapper'>
                            <div className='chats-content-text'>
                                <div className='chats-content-text' style={{opacity: "70%"}}>{role}:</div>{text.substring(0,20)}{text.length > 20 ? '...' : ''}
                            </div>
                            <div className='chats-time-delivered-text'>{date}</div>
                        </div>
                    </div>
                </Link>
            );
        });
    }

    return (
        <div className='chats-wrapper'>
            <div className='profile-content-header'>Chats</div>
            <div className='chats-content-wrapper'>
                {loading ? <LoadingCircle/> : <div/>}
                {renderChats()}
            </div>
        </div>
    )

}

export default Chats;
