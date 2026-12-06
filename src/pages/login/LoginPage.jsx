import {courseIntent,authHref} from '../../utils/courseIntent.mjs';
// src/pages/login/LoginPage.jsx
import React, { useState } from "react";
import { Button, Form, Card, Container, Row, Col, Alert } from "react-bootstrap";
import { useAuth } from "../../context/temp";
import { useNavigate, useSearchParams, Link } from "react-router-dom";

function LoginPage() {
  const { login, completeTwoFactor, loading } = useAuth();
  const navigate = useNavigate();const [query]=useSearchParams();const intent=courseIntent(query.get('returnTo'));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const result = challenge ? await completeTwoFactor(challenge, verificationCode) : await login(email, password);
    if (result.requires2FA) {
      if (!result.challengeToken) { setError('Refresh this page and sign in again after the authentication update.'); return; }
      setChallenge(result.challengeToken); setPassword(''); return;
    }

    if (!result.ok) {
      setError(result.message);
      return;
    }

    if(intent)return navigate(intent,{replace:true});
    const roles = result.user?.roles || [];

    // SuperAdmins go to SuperAdmin control center
    if (roles.includes("SuperAdmin"))
      return navigate("/superadmin-dashboard");

    // Admins go to admin dashboard
    if (roles.includes("Admin"))
      return navigate("/admin-dashboard");

    // Learning is the default landing page for learners and scholars.
    if (roles.includes("Learner") || roles.includes("Scholar"))
      return navigate("/dashboard");

    return navigate("/");
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center min-vh-100 auth-page"
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '2rem 0'
      }}
    >
      <Container>
        <Row className="justify-content-center">
          <Col md={10} lg={8} xl={6}>
            <Card className="border-0 shadow-lg" style={{ borderRadius: '20px', overflow: 'hidden' }}>
              <Row className="g-0">
                <Col md={6} className="d-none d-md-block position-relative">
                  <div
                    className="h-100 d-flex flex-column justify-content-center align-items-center text-white p-5"
                    style={{
                      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)'
                    }}
                  >
                    <h2 className="fw-bold mb-3">Welcome Back!</h2>
                    <p className="text-center opacity-90">
                      Sign in to continue your learning journey
                    </p>
                    <div className="mt-4">
                      <div className="d-flex align-items-center mb-3">
                        <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                          📚
                        </div>
                        <span>Access your courses</span>
                      </div>
                      <div className="d-flex align-items-center mb-3">
                        <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                          🎓
                        </div>
                        <span>Track your progress</span>
                      </div>
                      <div className="d-flex align-items-center">
                        <div className="rounded-circle bg-white bg-opacity-25 p-3 me-3">
                          ⭐
                        </div>
                        <span>Learn from experts</span>
                      </div>
                    </div>
                  </div>
                </Col>

                <Col md={6}>
                  <Card.Body className="p-5">
                    <div className="text-center mb-4">
                      <h3 className="fw-bold gradient-text">Sign In</h3>
                      <p className="text-muted">Enter your credentials to access your account</p>
                    </div>

                    {error && (
                      <Alert variant="danger" className="rounded-3">
                        {error}
                      </Alert>
                    )}

                    <Form onSubmit={handleSubmit} autoComplete="on">
                      {!challenge && <><Form.Group className="mb-3">
                        <Form.Label className="fw-semibold">Email / Username</Form.Label>
                        <Form.Control
                          type="text"
                          name="email" autoComplete="username"
                          placeholder="Enter your email or username"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="py-3"
                        />
                      </Form.Group>

                      <Form.Group className="mb-4">
                        <Form.Label className="fw-semibold">Password</Form.Label>
                        <div className="position-relative">
                          <Form.Control
                            name="password" autoComplete="current-password" type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="py-3 pe-5 custom-password-input"
                          />
                          <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}
                            onClick={() => setShowPassword(!showPassword)}
                            style={{
                              position: 'absolute',
                              right: '15px',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              cursor: 'pointer',
                              color: '#6c757d'
                            }}
                          >
                            <i className={`bi ${showPassword ? 'bi-eye' : 'bi-eye-slash'} fs-5`} aria-hidden="true"></i>
                          </button>
                        </div>
                      </Form.Group>

                      </>}
                      {challenge && <Form.Group className="mb-3">
                        <Form.Label>Authenticator or recovery code</Form.Label>
                        <Form.Control value={verificationCode} onChange={e => setVerificationCode(e.target.value)} autoComplete="one-time-code" maxLength={39} required />
                        <Button type="button" variant="link" onClick={() => { setChallenge(null); setVerificationCode(''); setError(null); }}>Start sign-in again</Button>
                      </Form.Group>}
                      <div className="d-flex justify-content-end mb-3">
                        <Link
                          to="/forgot-password"
                          className="text-decoration-none small"
                          style={{ color: 'var(--primary-color)' }}
                        >
                          Forgot Password?
                        </Link>
                      </div>

                      <Button
                        type="submit"
                        disabled={loading}
                        className="w-100 py-3 fw-semibold"
                        variant="primary"
                      >
                        {loading ? "Signing in..." : "Sign In"}
                      </Button>
                    </Form><p className="small text-center mt-3 mb-0"><Link to="/withdrawal">Withdraw from a contract</Link></p>

                    <div className="text-center mt-4">
                      <p className="text-muted mb-0">
                        Don't have an account?{" "}
                        <Link
                          to={authHref("register",intent)}
                          className="text-decoration-none fw-semibold"
                          style={{ color: 'var(--primary-color)' }}
                        >
                          Create Account
                        </Link>
                      </p>
                    </div>
                  </Card.Body>
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default LoginPage;
