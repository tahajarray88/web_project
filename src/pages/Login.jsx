import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  HeartPulse,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const registrationMessage = location.state?.registrationMessage || "";

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      await login(email.trim(), password);
      // App.jsx handles the redirect automatically.
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* LEFT BRAND PANEL */}
      <div className="auth-brand-panel">
        <Link to="/" className="brand">
          <HeartPulse size={34} />

          <span>
            Nova<span className="brand-accent">Care</span>
          </span>
        </Link>

        <div className="auth-brand-content">
          <span className="eyebrow">YOUR HEALTH, OUR PRIORITY</span>

          <h1>Care that feels closer.</h1>

          <p>
            Book appointments, find trusted professionals, and take control of
            your health with NovaCare.
          </p>
        </div>

        <div className="brand-footer">Better health. Brighter tomorrow.</div>
      </div>

      {/* RIGHT LOGIN PANEL */}
      <div className="auth-form-panel">
        <div className="auth-form-wrapper">
          <div className="mobile-brand brand">
            <HeartPulse size={30} />

            <span>
              Nova<span className="brand-accent">Care</span>
            </span>
          </div>

          <span className="eyebrow">WELCOME BACK</span>

          <h2>Sign in to NovaCare</h2>

          <p className="form-description">
            Your healthcare journey continues here.
          </p>

          {/* REGISTRATION SUCCESS / APPROVAL MESSAGE */}
          {registrationMessage && (
            <div
              className="auth-alert"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "16px",
                marginBottom: "20px",
                borderRadius: "12px",
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
              }}
            >
              <CheckCircle size={22} style={{ flexShrink: 0 }} />

              <div>
                <strong>Application submitted successfully!</strong>

                <p style={{ margin: "6px 0 0" }}>{registrationMessage}</p>
              </div>
            </div>
          )}

          {/* LOGIN ERROR */}
          {error && <div className="auth-alert-error">{error}</div>}

          {/* LOGIN FORM */}
          <form onSubmit={handleSubmit}>
            <div className="input-wrapper">
              <label>Email address</label>

              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="input-wrapper">
              <label>Password</label>

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          {/* APPROVAL REMINDER */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginTop: "20px",
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            <ShieldCheck size={17} />

            <span>Professional accounts require administrator approval.</span>
          </div>

          <p className="auth-switch">
            Don't have an account? <Link to="/register">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
