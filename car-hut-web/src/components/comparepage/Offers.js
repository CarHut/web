import '../../css/comparepage/Offers.css'
import { useEffect, useState } from "react";
import APIMethods from "../../api/APIMethods";
import { LazyLoadImage } from 'react-lazy-load-image-component';

function Offers({ graphChangeContent, filters, numOfOffers }) {

    const [offers, setOffers] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [images, setImages] = useState([]);
    const [pages, setPages] = useState(1);

    useEffect(() => {
        if (graphChangeContent !== null && graphChangeContent !== undefined) {
            if (graphChangeContent.type === 'median') {
                fetchOffersForMedianPoint(graphChangeContent.value);
            } else if (graphChangeContent.type === 'minmax') {
                fetchOffersForMinMaxPoint(graphChangeContent.value, graphChangeContent.valType);
            }
        }
    }, [graphChangeContent]);

    useEffect(() => {
        fetchOffersWithFilters();
    }, [filters]);

    useEffect(() => {
        if (graphChangeContent === null || graphChangeContent === undefined) {
            fetchOffersWithFilters();
        } else {
            pickAndFetchOffersWithGraphData();
        }
    }, [currentPage]);

    useEffect(() => {
        console.log(offers);
        fetchImagesForOffers();
    }, [offers]);

    useEffect(() => {
        setPages(Math.ceil(numOfOffers / 10));
    }, [numOfOffers])

    const pickAndFetchOffersWithGraphData = () => {
        if (graphChangeContent === null || graphChangeContent === undefined) {
            return;
        }

        if (graphChangeContent.type === 'median') {
            fetchOffersForMedianPoint(graphChangeContent.value);
        } else if (graphChangeContent.type === 'minmax') {
            fetchOffersForMinMaxPoint(graphChangeContent.value, graphChangeContent.valType);
        }
    }

    const fetchOffersForMinMaxPoint = async (minmaxVal, minmaxValType) => {
        const offersFilterModel = {
            brandId: filters.brandId,
            modelId: filters.modelId,
            priceFrom: filters.priceFrom,
            priceTo: filters.priceTo,
            mileageFrom: filters.milFrom,
            mileageTo: filters.milTo,
            yearFrom: filters.yearFrom,
            yearTo: filters.yearTo,
            location: null,
            fuel: filters.fuelType,
            powerFrom: filters.powerFrom,
            powerTo: filters.powerTo,
            displacementFrom: filters.disFrom,
            displacementTo: filters.disTo,
            gearbox: filters.gearbox,
            models: [],
            bodyTypes: [],
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo
        }
        try {
            setOffers(await APIMethods.getOffersForMinMaxPoint(minmaxVal, minmaxValType, offersFilterModel, 10, currentPage));
        } catch (error) {
            console.log(`Cannot fetch offers for min/max point. Error: ${error}`);
        }
    }

    const fetchOffersForMedianPoint = async (medianVal) => {
        const offersFilterModel = {
            brandId: filters.brandId,
            modelId: filters.modelId,
            priceFrom: filters.priceFrom,
            priceTo: filters.priceTo,
            mileageFrom: filters.milFrom,
            mileageTo: filters.milTo,
            yearFrom: filters.yearFrom,
            yearTo: filters.yearTo,
            location: null,
            fuel: filters.fuelType,
            powerFrom: filters.powerFrom,
            powerTo: filters.powerTo,
            displacementFrom: filters.disFrom,
            displacementTo: filters.disTo,
            gearbox: filters.gearbox,
            models: [],
            bodyTypes: [],
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo
        }
        try {
            setOffers(await APIMethods.getOffersForMedianPoint(medianVal, offersFilterModel, 10, currentPage));
        } catch (error) {
            console.log(`Cannot fetch offers for median point. Error: ${error}`);
        }
    }

    const fetchImagesForOffers = async () => {
        const imagesTemp = [];
        if (offers === null || offers === undefined) {
            return;
        }
        for (const offer of offers) {
            const dataUrl = await APIMethods.getFirstImageDataUrl(offer.id);
            if (dataUrl !== null) {
                imagesTemp.push({
                    offerId: offer.id,
                    img: dataUrl
                });
            } else {
                imagesTemp.push({
                    offerId: offer.id,
                    img: `image-not-found`
                });
            }
        }
        setImages(imagesTemp);
    }

    const fetchOffersWithFilters = async () => {
        const offersFilterModel = {
            brandId: filters.brandId,
            modelId: filters.modelId,
            priceFrom: filters.priceFrom,
            priceTo: filters.priceTo,
            mileageFrom: filters.milFrom,
            mileageTo: filters.milTo,
            yearFrom: filters.yearFrom,
            yearTo: filters.yearTo,
            location: null,
            fuel: filters.fuelType,
            powerFrom: filters.powerFrom,
            powerTo: filters.powerTo,
            displacementFrom: filters.disFrom,
            displacementTo: filters.disTo,
            gearbox: filters.gearbox,
            models: [],
            bodyTypes: [],
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo
        }
        try {
            setOffers(await APIMethods.getOffersWithFilters(offersFilterModel, null, null, 10, currentPage));
        } catch (error) {
            console.log(`Cannot fetch offers with filters. Error: ${error}`);
        }
    }

    const generateOffers = () => {
        if (offers === null || offers === undefined) {
            return [];
        }
        const offersArray = []
        offers.map((offer, idx) => {
            offersArray.push(
                <div id={idx} className="offer-wrapper">
                    <div className="offer-left-wrapper">
                        <div className="offer-header">{offer.header}</div>
                        <div className='offer-params'>
                            <div className='offer-params-column'>
                                <div className='offer-params-row'>{offer.fuel}</div>
                                <div className='offer-params-row'>{offer.year}</div>
                                <div className='offer-params-row'>{offer.mileage} km</div>
                            </div>
                            <div className='offer-params-column'>
                                <div className='offer-params-row'>{offer.gearbox}</div>
                                <div className='offer-params-row'>{offer.power} kW</div>
                                <div className='offer-params-row'>{offer.drivetrain}</div>
                            </div>
                            <div className='offer-params-column'>
                                
                            </div>
                        </div>
                        <div className='offer-price-label'>{offer.price} €</div>
                        <div className='offer-params-row'>{(offer.date ?? offer.dateAdded) ? new Date(offer.date ?? offer.dateAdded).toLocaleDateString() : ''}</div>
                    </div>
                    <div className="offer-right-wrapper">
                    <LazyLoadImage
                        className='offer-img-miniature'
                        alt={offer.id}
                        height={"200px"}
                        src={images.length > 0 && images !== null && images !== undefined ? images.filter((img) => img.offerId === offer.id).length !== 0 ? images.filter((img) => img.offerId === offer.id)[0].img : require('../../images/carhut_logo.png') : require('../../images/carhut_logo.png')}
                        width={"auto"} />
                    </div>
                </div>
            ) 
        });
        
        return offersArray;

    }

    const onPickedPage = (pageNum) => {
        setCurrentPage(pageNum);
    }

    const generatePageNumbers = () => {
        // Pages are 1-based; never show page numbers below 1 or above the last page.
        const startIdx = Math.max(1, currentPage < 3 ? 1 : currentPage > pages - 2 ? pages - 4 : currentPage - 2);
        const endIdx = Math.min(startIdx + 5, Math.max(pages, 1) + 1);
        const pageNumbersArr = [];
        for (let i = startIdx; i < endIdx; i++) {
            if (i === currentPage) {
                pageNumbersArr.push(<div className='page-number-wrapper selected' onClick={(e) => onPickedPage(i)}>{i}</div>)    
            } else {
                pageNumbersArr.push(<div className='page-number-wrapper' onClick={(e) => onPickedPage(i)}>{i}</div>)
            }
        }
        return (
            <div className='page-numbers-wrapper'>
                {pageNumbersArr.map((number) => number)}
            </div>
        )
    }

    return (
        <div>
            <div className="offers">{generateOffers()}</div>
            {generatePageNumbers()}
        </div>
    );
}

export default Offers;