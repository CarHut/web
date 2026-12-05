import '../../css/userprofilepage/SavedCars.css';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import APIMethods from '../../api/APIMethods';
import LoadingCircle from '../maincomponents/LoadingCircle';

function SavedCars() {
 
    const [cars, setCars] = useState([]);
    const [imagesForDisplayedCars, setImagesForDisplayedCars] = useState([]);

    const [loading, setLoading] = useState(false);

    const fetchSavedCarsByUserId = async () => {
        setLoading(true);
        setTimeout(async () => {
            try {
                setCars(await APIMethods.getSavedCars());
                setLoading(false);
            } catch (error) {
                console.log(`[UserProfilePage][SavedCars][fetchSavedCarsByUserId][ERROR] - Cannot fetch saved cars. Stack trace message: ${error}`);
                setLoading(false);
            }
        }, 1000);
    }

    useEffect(() => {
        fetchSavedCarsByUserId();
    }, []);

    const removeCarFromWishList = async (id) => {
        try {
            await APIMethods.removeSavedCar(id); // DELETE, 204
            fetchSavedCarsByUserId();
        } catch (error) {
            console.log(`[UserProfilePage][SavedCars][removeCarFromWishList][ERROR] - Cannot remove car from wishlist with id=${id}. Stack trace message: ${error}`);
        }
    }

    useEffect(() => {
        fetchImagesForDisplayedCars();
    }, [cars]);

    const fetchImagesForDisplayedCars = async () => {
        const imageList = [];
        for (let i = 0; i < cars.length; i++) {
            // null when the offer has no image (404)
            imageList.push(await APIMethods.getFirstImageDataUrl(cars[i].id));
        }
        setImagesForDisplayedCars(imageList);
    } 

    const renderSavedCars = () => {
        const offerElements = [];

        for (let i = 0; i < cars.length; i++) {
            const car = cars[i];
            const imageSrc = imagesForDisplayedCars[i] ? imagesForDisplayedCars[i] : require('../../images/carhut_logo.png');
            
            offerElements.push(<div>
                <Link
                    to={`/carOffer?carId=${car.id}`}
                    style={{textDecoration: 'none'}}
                >
                    <div className='saved-car-offer-wrapper' key={i}>
                        <div className='saved-car-offer-left-wrapper'>
                            <div className='saved-car-offer-car-title'>{car.header}</div>
                            <div className='saved-car-stats-wrapper'>
                                <div className='saved-car-stats-column'>
                                    <div className='saved-car-stats-text'>{car.mileage}</div>
                                    <div className='saved-car-stats-text'>{car.registration}</div>
                                    <div className='saved-car-stats-text'>{car.enginePower}</div>
                                    <div className='saved-car-stats-text'>{car.fuel}</div>
                                </div>
                                <div className='saved-car-stats-column'>
                                    <div className='saved-car-stats-text'>{car.bodyType}</div>
                                    <div className='saved-car-stats-text'>{car.gearbox}</div>
                                    <div className='saved-car-stats-text'>{car.powertrain}</div>
                                    <div className='saved-car-stats-text'>{car.fuelConsumption}</div>  
                                </div>
        
                                <div className='saved-car-stats-column'>
                                    <div className='saved-car-stats-text'>Seller</div>
                                    <div className='line-container-seller'/>
                                    <div className='saved-car-stats-text'>{car.sellerName}</div>
                                    <div className='saved-car-stats-text'>{car.sellerAddress}</div>
                                </div>
                            </div>
                        </div>
                        <div className='saved-car-offer-right-wrapper'>
                            <img className='saved-car-img' src={imageSrc}/>
                            <div className='saved-car-stats-column-right-wrapper'>
                                <div className='saved-car-stats-price-text'>{car.price}</div>
                                <div className='saved-car-stats-price-rating-text'>Good price</div>
                            </div>
                        </div>
                    </div>
                </Link>
                <div className='x-button' onClick={() => removeCarFromWishList(car.id)}>×</div>
                <div className='offers-line-separator'/>
            </div>);
        }

        return offerElements;
    }

    return (
        <div className='saved-cars-wrapper'>
            <div className='profile-content-header'>Saved cars</div>
            <div className='saved-cars-content-wrapper'>
                {loading ? <LoadingCircle/> : <div/>}
                {renderSavedCars()}
            </div>
        </div>
    )

}

export default SavedCars;