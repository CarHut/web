import { useLocation, useNavigate } from 'react-router-dom';
import '../../css/addcarpage/Summary.css';
import CarMainSection from '../carofferpage/CarMainSection';
import { useState } from 'react';
import APIMethods from '../../api/APIMethods';
import LoadingCircle from '../../components/maincomponents/LoadingCircle'
import RegularButton from '../maincomponents/RegularButton';

function Summary() {
    
    const loc = useLocation();
    const nav = useNavigate();
    const [carModel, setCarModel] = useState(loc.state);
    const [showErrorMessage, setShowErrorMessage] = useState(false);

    const [loading, setLoading] = useState(false);

    const buttonSizingWidth = {
        standardSize: '15vw',
        mediumSize: '25vw',
        smallSize: '35vw'
    }
    
    const buttonSizingHeight = {
        standardSize: '4vw',
        mediumSize: '6vw',
        smallSize: '8vw'
    }

    const handleCreatedOffer = async () => {

        setLoading(true);

        let brandId = "";
        let modelId = "";
        try {
            brandId = await APIMethods.getBrandIdFromBrandName(carModel.brandId);
            modelId = await APIMethods.getModelIdByModelName(carModel.modelId, brandId);    
        } catch (error) {
            console.log(`[AddCarPage][Summary][handleCreatedOffer][ERROR] - Cannot fetch brandId or modelId from server. Stack trace message: ${error}`);
            setShowErrorMessage(true);
            setLoading(false);
            return;
        }
        // Numeric columns (price, mileage, year, power, displacement) must be whole numbers or empty.
        const digitsOnly = (value) => (value === undefined || value === null ? "" : String(value).replace(/[^0-9]/g, ""));
        const yearOf = (value) => {
            const match = String(value ?? "").match(/[0-9]{4}/);
            return match ? match[0] : "";
        };

        // Fields of the backend Offer model. Features, consumption, colours other than the exterior one, etc.
        // have no column in the monolith yet and are not sent. sellerId is set to the logged-in user id in APIMethods.addOffer.
        const offer = {
            brandId: brandId,
            modelId: modelId,
            header: carModel.header,
            price: digitsOnly(carModel.price),
            fuel: carModel.fuel,
            year: yearOf(carModel.registration),
            displacement: digitsOnly(carModel.engineDisplacement),
            mileage: digitsOnly(carModel.mileage),
            bodyType: carModel.bodyType ?? "Not stated",
            gearbox: carModel.gearbox,
            drivetrain: carModel.powertrain,
            color: carModel.exteriorColorId,
            location: carModel.sellerAddress,
            moreInfo: carModel.description,
            power: digitsOnly(carModel.enginePower)
        };

        try {
            // multipart: part "json" = offer, parts "files" = images; answers 201 + new offer id
            await APIMethods.addOffer(offer, carModel.images);
            nav("/addCar/success");
        } catch (error) {
            console.log(`[AddCarPage][Summary][handleCreatedOffer][ERROR] - Cannot save car offer to server. Stack trace message: ${error}`);
            setShowErrorMessage(true);
            setLoading(false);
        }
        setLoading(false);
    }

    return (
        <div>
            <div className='add-car-summary-section'>
                <div className='add-car-summary-header'>That's it! Now double check whether all information is ok.</div>
                <div className='add-car-line-container'/>
                <RegularButton
                    label={'Create offer'}
                    buttonWidth={buttonSizingWidth}
                    buttonHeight={buttonSizingHeight}
                    onClickHandler={(e) => handleCreatedOffer(e)}
                />
                {loading ? <LoadingCircle/> : <div/>}
                {showErrorMessage ? <div className='error-text'>Something went wrong! Try again later.</div> : <div/>}
            </div>
            {carModel === undefined ? <div/> : <CarMainSection carId={null} carModel={carModel} stateType={'add'}/>}
        </div>
    );
}

export default Summary;