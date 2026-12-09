import {courseIntent,authHref} from '../utils/courseIntent.mjs';
// src/pages/RegUser.jsx
import React, { useState } from "react";
import { useNavigate,useSearchParams } from "react-router-dom";
import { Container, Row, Col, Card, Form, Button, Modal } from "react-bootstrap";
import axios from "axios";
import teacher from "../assets/teacher.png";
import {useLegalDocument} from "../legal/LegalDocument";

function RegisterPage() {
  const navigate = useNavigate();const [query]=useSearchParams();const intent=courseIntent(query.get('returnTo'));
  const {doc:accountRules,error:termsError,retry:retryTerms}=useLegalDocument('learner');
  const [operationId]=useState(()=>crypto.randomUUID());
  const [fname, setFname] = useState("");
  const [lname, setLname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [modalMessage, setModalMessage] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [modalSuccess, setModalSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setShowModal(false);
    if (modalSuccess) navigate(authHref("login",intent));
  };

  // Password validation function
  const validatePassword = (pwd) => {
    const errors = [];
    if (pwd.length < 8) errors.push("at least 8 characters");
    if (!/[A-Z]/.test(pwd)) errors.push("one uppercase letter");
    if (!/[a-z]/.test(pwd)) errors.push("one lowercase letter");
    if (!/[0-9]/.test(pwd)) errors.push("one number");
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pwd)) errors.push("one special character (!@#$%^&*...)");
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if(!termsAccepted||!accountRules){setModalSuccess(false);setModalMessage(!termsAccepted?'Please review and agree to the account rules.':'Account terms have not loaded. Check your connection, then use Retry account terms below the checkbox.');setShowModal(true);return;}

    // Validate password strength
    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      setModalMessage(`Password must contain: ${passwordErrors.join(", ")}`);
      setModalSuccess(false);
      setShowModal(true);
      return;
    }

    if (password !== confirmPassword) {
      setModalMessage("Passwords do not match");
      setModalSuccess(false);
      setShowModal(true);
      return;
    }

    const payload = {
      fname,
      lname,
      email,
      password,
      operationId, ageEligible16:termsAccepted, legalAcceptance:{accepted:true,version:accountRules.version,sha256:accountRules.sha256}
    };

    setLoading(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:3001/api"}/auth`,
        payload,
        {timeout:30000}
      );
      setModalMessage("Registration successful!");
      setModalSuccess(true);
      setShowModal(true);
    } catch (err) {
      setModalMessage(err.response?.data?.message || 'We could not confirm registration. Check your connection and try signing in before submitting again.');
      setModalSuccess(false);
      setShowModal(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container
      className="d-flex align-items-center justify-content-center registration-page"
      style={{
        minHeight: "100vh",
        backgroundImage: `url(${teacher})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <Row>
        <Col md={12}>
          <Card style={{ width: "25rem", maxWidth:"100%" }}>
            <Card.Body>
              <Card.Title>Create Account</Card.Title>
              <Form onSubmit={handleSubmit}><p>By creating an account, you agree to our <a href="/account-rules" target="_blank" rel="noreferrer">basic account and acceptable-use rules</a>. Please read our <a href="/privacy-policy">Privacy Policy</a>.</p>
                <Form.Group className="mb-3">
                  <Form.Label>First Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="fname" autoComplete="given-name" value={fname}
                    onChange={(e) => setFname(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Last Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="lname" autoComplete="family-name" value={lname}
                    onChange={(e) => setLname(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email" autoComplete="username" value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    name="password" autoComplete="new-password" value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <Form.Text className="text-muted">
                    Min 8 characters with uppercase, lowercase, number, and special character
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Confirm Password</Form.Label>
                  <Form.Control
                    type="password"
                    name="confirmPassword" autoComplete="new-password" value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox" required aria-required="true"
                    id="terms-checkbox"
                    checked={termsAccepted}
                    onChange={e=>setTermsAccepted(e.target.checked)}
                    label={
                      <span>
                        By checking this box, I confirm that I am at least 16 years old and agree to the applicable{" "}
                        <a
                          className="text-primary" 
                          style={{ cursor: 'pointer', textDecoration: 'underline' }}
                          href="/account-rules" target="_blank" rel="noreferrer"
                        >
                          account terms
                        </a>.
                      </span>
                    }
                  />
                </Form.Group>

                {!accountRules&&<div id="registration-terms-state" className="mb-3" role={termsError?'alert':'status'} aria-live="polite"><p className="mb-2">{termsError||'Loading account terms. Registration requires these terms to load.'}</p><Button type="button" variant="outline-primary" onClick={retryTerms}>Retry account terms</Button></div>}
                {!termsAccepted&&<p className="text-muted small">Check the required age and account terms box above to register.</p>}
                <Button type="submit" disabled={loading||!termsAccepted} aria-describedby={!accountRules?'registration-terms-state':undefined}>
                  {loading ? "Registering..." : "Register"}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Result Modal */}
      <Modal show={showModal} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>{modalSuccess ? "Success" : "Error"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>{modalMessage}</Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={handleClose}>
            {modalSuccess ? "Go to Login" : "Close"}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default RegisterPage;
