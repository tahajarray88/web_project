import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  Stethoscope,
  HeartPulse,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  name: "",
  email: "",
  password: "",
  dateOfBirth: "",
  gender: "",
  country: "Tunisia",
  city: "",
  phone: "",
  role: "patient",
  specialty: "",
  qualification: "",
  licenseNumber: "",
  yearsExperience: "0",
  clinic: "",
};

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const calculateAge = () => {
    if (!form.dateOfBirth) return null;

    const birth = new Date(form.dateOfBirth);
    const today = new Date();

    let age = today.getFullYear() - birth.getFullYear();

    if (
      today.getMonth() < birth.getMonth() ||
      (today.getMonth() === birth.getMonth() &&
        today.getDate() < birth.getDate())
    ) {
      age--;
    }

    return age;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      return setError("Password must contain at least 8 characters.");
    }

    if (calculateAge() === null || calculateAge() < 0) {
      return setError("Please enter a valid date of birth.");
    }

    if (!form.gender) {
      return setError("Please select your gender.");
    }

    if (
      (form.role === "doctor" || form.role === "nurse") &&
      !form.licenseNumber.trim()
    ) {
      return setError("Professional license number is required.");
    }

    if (form.role === "doctor" && !form.specialty.trim()) {
      return setError("Please enter your medical specialty.");
    }

    if (form.role === "nurse" && !form.qualification.trim()) {
      return setError("Please enter your nursing qualification.");
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      yearsExperience: Number(form.yearsExperience),
    };

    setLoading(true);

    try {
      const result = await register(payload);

      // Doctors and nurses must wait for admin approval.
      if (result.requiresApproval) {
        navigate("/login", {
          state: {
            registrationMessage: result.message,
          },
        });

        return;
      }

      // Patients are logged in immediately.
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    {
      value: "patient",
      label: "Patient",
      icon: UserRound,
      description: "Book appointments & care",
    },
    {
      value: "doctor",
      label: "Doctor",
      icon: Stethoscope,
      description: "Manage your consultations",
    },
    {
      value: "nurse",
      label: "Nurse",
      icon: HeartPulse,
      description: "Join the care team",
    },
  ];

  return (
    <div className="auth-page">
      <div className="register-card">
        {/* HEADER */}
        <div className="register-header">
          <div className="register-logo">
            <HeartPulse size={26} />
          </div>

          <span className="auth-eyebrow">JOIN NOVACARE</span>

          <h1>Create your account</h1>

          <p>
            Your healthcare journey starts with a{" "}
            <span className="text-accent">healthier connection.</span>
          </p>
        </div>

        {/* ROLE SELECTOR */}
        <div className="role-selector">
          {roles.map(({ value, label, icon: Icon, description }) => (
            <button
              type="button"
              key={value}
              className={`role-option ${
                form.role === value ? "role-option-active" : ""
              }`}
              onClick={() =>
                setForm((previous) => ({
                  ...previous,
                  role: value,
                }))
              }
            >
              <Icon size={22} />
              <strong>{label}</strong>
              <span>{description}</span>
            </button>
          ))}
        </div>

        {/* APPROVAL INFORMATION */}
        {form.role !== "patient" && (
          <div className="auth-alert">
            <ShieldCheck size={20} />

            <span>
              Your professional account will require administrator approval
              before you can access NovaCare.
            </span>
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && <div className="auth-alert auth-alert-error">{error}</div>}

        {/* REGISTRATION FORM */}
        <form onSubmit={handleSubmit} className="register-form">
          {/* PERSONAL INFORMATION */}
          <div className="form-section-title">
            <span>01</span>
            Personal information
          </div>

          <div className="form-grid">
            <div className="form-group form-full">
              <label>Full name *</label>

              <input
                name="name"
                value={form.name}
                onChange={updateField}
                placeholder="Enter your full name"
                required
              />
            </div>

            <div className="form-group">
              <label>Email address *</label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label>Phone number</label>

              <input
                type="tel"
                name="phone"
                value={form.phone}
                onChange={updateField}
                placeholder="+216 ..."
              />
            </div>

            <div className="form-group">
              <label>Date of birth *</label>

              <input
                type="date"
                name="dateOfBirth"
                value={form.dateOfBirth}
                onChange={updateField}
                max={new Date().toISOString().split("T")[0]}
                required
              />

              {form.dateOfBirth && (
                <small className="field-hint">
                  Age: {calculateAge()} years
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Gender *</label>

              <select
                name="gender"
                value={form.gender}
                onChange={updateField}
                required
              >
                <option value="" hidden>
                  Select your gender
                </option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div className="form-group">
              <label>Country *</label>

              <input
                name="country"
                value={form.country}
                onChange={updateField}
                required
              />
            </div>

            <div className="form-group">
              <label>City *</label>

              <input
                name="city"
                value={form.city}
                onChange={updateField}
                placeholder="Your city"
                required
              />
            </div>
          </div>

          {/* PROFESSIONAL INFORMATION */}
          {form.role !== "patient" && (
            <>
              <div className="form-section-title">
                <span>02</span>
                Professional information
              </div>

              <div className="form-grid">
                {form.role === "doctor" && (
                  <div className="form-group form-full">
                    <label>Medical specialty *</label>

                    <input
                      name="specialty"
                      value={form.specialty}
                      onChange={updateField}
                      placeholder="e.g. Cardiology, Dermatology..."
                      required
                    />
                  </div>
                )}

                {form.role === "nurse" && (
                  <div className="form-group form-full">
                    <label>Qualification *</label>

                    <input
                      name="qualification"
                      value={form.qualification}
                      onChange={updateField}
                      placeholder="Your nursing qualification"
                      required
                    />
                  </div>
                )}

                <div className="form-group form-full">
                  <label>Professional license number *</label>

                  <input
                    name="licenseNumber"
                    value={form.licenseNumber}
                    onChange={updateField}
                    placeholder="Enter your official license number"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Years of experience</label>

                  <input
                    type="number"
                    name="yearsExperience"
                    value={form.yearsExperience}
                    onChange={updateField}
                    min="0"
                    max="70"
                  />
                </div>

                <div className="form-group">
                  <label>Clinic / Hospital</label>

                  <input
                    name="clinic"
                    value={form.clinic}
                    onChange={updateField}
                    placeholder="Optional"
                  />
                </div>
              </div>
            </>
          )}

          {/* ACCOUNT SECURITY */}
          <div className="form-section-title">
            <span>{form.role === "patient" ? "02" : "03"}</span>
            Account security
          </div>

          <div className="form-group">
            <label>Password *</label>

            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={updateField}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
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

            <small className="field-hint">
              Use at least 8 characters for your password.
            </small>
          </div>

          {/* SUBMIT */}
          <button type="submit" className="register-submit" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}

            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* FOOTER */}
        <div className="register-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
