import { Container, Row, Col, Card } from "react-bootstrap";
import { Mail, MapPin, Users } from "lucide-react";
import './contactus.css';

function ContactUs() {
    return(
        <section className="contact-section py-5">
            <Container>
                <h1 className="fw-bold text-primary text-center mb-5">
                Contact Details
                </h1>

                <Row className="justify-content-center mb-4">
                {/* Team Lead */}
                <Col md={5} className="mb-4">
                    <Card className="shadow-sm contact-card p-3 border-0 h-100">
                    <Card.Body>
                        <Users className="icon mb-3 text-primary" size={32} />
                        <h5 className="fw-semibold">Abdul-Satar Salisu</h5>
                        <p className="text-muted mb-1">Team Lead</p>
                        <p className="mb-0">
                        <Mail className="me-2 text-secondary" size={18} />
                        <a
                            href="mailto:info@myuniclips.com"
                            className="contact-link"
                        >
                            info@myuniclips.com
                        </a>
                        </p>
                    </Card.Body>
                    </Card>
                </Col>

                </Row>


            </Container>
        </section>
    )
}

export default ContactUs;
