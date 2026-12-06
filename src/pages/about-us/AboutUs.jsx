import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import ContactUs from "./components/contactUs";
import Description from "./components/description";
import Faq from "./components/faq";
import Mission from "./components/mission";

function AboutUs() {
    const location = useLocation();

    // Scroll to section based on hash in URL


    return(
        <>
            <Description />
            <Mission />
            <div id="contact">
                <ContactUs />
            </div>
            <div id="faq">
                <Faq />
            </div>
        </>
    )
}

export default AboutUs;