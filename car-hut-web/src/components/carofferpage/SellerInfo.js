import { Link } from 'react-router-dom';
import APIMethods from '../../api/APIMethods';
import '../../css/carofferpage/SellerInfo.css';
import { useEffect, useState } from 'react';
import Star from '../maincomponents/Star';
import RateSellerOverlay from '../maincomponents/RateSellerOverlay';


function SellerInfo({car}) {

    const [offersNum, setOffersNum] = useState('');
    const [sellerFullName, setSellerFullName] = useState('');
    const [sellerEmail, setSellerEmail] = useState('');
    const [sellerUsername, setSellerUsername] = useState('');
    const [sellerRating, setSellerRating] = useState(null);
    const [canAccessChat, setCanAccessChat] = useState(false);

    const [showSendMessageError, setShowSendMessageError] = useState(false);
    const [showRateSellerOverlay, setShowRateSellerOverlay] = useState(false);

    const starWidthSizing = {
        smallSize: "5vw",
        mediumSize: "3vw",
        standardSize: "2.2vw"
    }; 

    const starHeightSizing = {
        smallSize: "5vw",
        mediumSize: "3vw",
        standardSize: "2.2vw"
    };

    const fetchSellerRating = async () => {
        try {
            const rating = await APIMethods.getSellerRating(car.sellerId);
            setSellerRating(rating);
        } catch (error) {
            setSellerRating(null);
            console.log(`[CarOfferPage][SellerInfo][fetchSellerRating][ERROR] - Cannot fetch seller rating with sellerId=${car.sellerId}. Stack trace message: ${error}`);
        }
        
    }

    // The backend has no public seller-profile endpoint yet (name, e-mail, username, offer count by user id),
    // so these fields show neutral fallbacks instead of calling endpoints that do not exist.
    const applySellerFallbacks = () => {
        const isMe = car.sellerId !== undefined && car.sellerId !== null && String(car.sellerId) === localStorage.getItem('userId');
        setSellerFullName(isMe ? 'You' : 'Private seller');
        setSellerEmail('Not available');
        setOffersNum('Not available');
        setSellerUsername(isMe ? localStorage.getItem('username') : '');
    }

    const pickRoute = () => {
        const usernameParam = sellerUsername ? `&username=${encodeURIComponent(sellerUsername)}` : '';
        return `/userProfile/chats/with?userId=${encodeURIComponent(car.sellerId)}${usernameParam}`;
    }

    const handleChatAccessibility = async () => {
        // User isn't logged in
        if (localStorage.getItem('token') === null || localStorage.getItem('userId') === null) {
            setCanAccessChat(false);
            return;
        }

        // User cannot send message to themselves
        if (String(car.sellerId) === localStorage.getItem('userId')) {
            setCanAccessChat(false);
            return;
        }

        setCanAccessChat(true);
    }

    useEffect(() => {
        applySellerFallbacks();
        fetchSellerRating();
        handleChatAccessibility();
    }, []);

    return (
        <div className='seller-info-body'>
            <div className='seller-info-header'>Seller</div>
            <div className='seller-info-line-container'/>
            <div className='seller-info-content-body'>
                <div className='seller-info-content-header-wrapper'>
                    <div className='seller-info-content-body-name-text'>{sellerFullName}</div>
                    <a
                        style={{ visibility: canAccessChat ? "visible" : "hidden" }}
                        href={pickRoute()}
                    >
                        <img className='seller-info-chat-img' src={require('../../images/userprofilepage/chats.png')}/>
                    </a>   
                    <Star width={starWidthSizing} height={starHeightSizing} color={"gold"} rotation={"0"} hoverState={true} onClickHandler={(e) => { e.preventDefault(); setShowRateSellerOverlay(!showRateSellerOverlay); }}/>        
                    {showRateSellerOverlay ? <RateSellerOverlay sellerId={car.sellerId} sellerRating={sellerRating}/> : <div/>}         
                    {showSendMessageError ? <div className='seller-info-error-text'>Cannot send message to yourself!</div> : <div/>}
                </div>
                <div className='seller-info-content-row-wrapper'>
                    <div className='seller-info-content-column-wrapper'>
                        <div className='seller-info-content-body-text-opacity'>E-mail</div>
                        <div className='seller-info-content-body-text-opacity'>Offers posted</div>
                        <div className='seller-info-content-body-text-opacity'>Seller rating</div>
                        <div className='seller-info-content-body-text-opacity'>Number of ratings</div>
                    </div>
                    <div className='seller-info-content-column-wrapper'>
                        <div className='seller-info-content-body-text'>{sellerEmail}</div>
                        <div className='seller-info-content-body-text'>{offersNum}</div>
                        <div className='seller-info-content-body-text'>{sellerRating === null || sellerRating === undefined ? 'No rating' : sellerRating.rating}</div>
                        <div className='seller-info-content-body-text'>{sellerRating === null || sellerRating === undefined ? 0 : sellerRating.numOfRatings}</div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SellerInfo;