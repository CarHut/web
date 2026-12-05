import APIMethods from '../../api/APIMethods';
import '../../css/loginregisterpage/SuccessfulVerificationPage.css';
import Header from '../maincomponents/Header';
import { useEffect, useState } from 'react';

function SuccessfulVerificationPage() {

    const search = window.location.search;
    const params = new URLSearchParams(search); 
    const [verified, setVerified] = useState(false);


    const verifyAccount = async (token) => {
        try {
            // GET /auth/verify-registration?token= -> GenericResponseModel; unknown token -> 400 (throws)
            const response = await APIMethods.verifyAccount(token);
            setVerified(Boolean(response && response.bodyPayload === true));
        } catch (error) {
            console.log(`[SuccessfulVerificationPage][verifyAccount][ERROR] - ${error}`);
            setVerified(false);
        }
    }

    useEffect(() => {
        verifyAccount(params.get('token'));
    }, [])

    return (
        <div className='successful-verification-body'>
            <Header/>
            ({verified ?
                <div className='successful-verification-content-wrapper'>
                    <div className='successful-verification-content-header'>Successful!</div>
                    <div className='successful-verification-content-body'>
                        <div className='successful-verification-content-body-text'>
                            Briliant! <br/>
                            Your account has been verified.
                        </div>
                    </div>
                </div>
            : <div className='successful-verification-content-wrapper'>
                    <div className='successful-verification-content-header'>Something went wrong!</div>
                    <div className='successful-verification-content-body'>
                        <div className='successful-verification-content-body-text'>
                            Internal error (500).
                        </div>
                    </div>
                </div>
            })
            
        </div>
    );

}

export default SuccessfulVerificationPage;