import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Stethoscope,
  HeartPulse,
  FileText,
  ShieldCheck,
  Users,
} from "lucide-react";
import "../styles/landing.css";

const FEATURES = [
  {
    icon: <CalendarDays size={24} />,
    title: "For Patients",
    text: "Find a doctor and book a visit in a few clicks.",
    points: [
      "Search doctors by name or specialty",
      "Pick a free time slot",
      "Cancel or track your appointments",
      "Read your prescriptions and records",
    ],
  },
  {
    icon: <Stethoscope size={24} />,
    title: "For Doctors",
    text: "Run your schedule and build your care team.",
    points: [
      "Accept or decline appointment requests",
      "Write diagnoses and prescriptions",
      "Book a nurse for any task you need",
      "Give the nurse your own instructions",
    ],
  },
  {
    icon: <HeartPulse size={24} />,
    title: "For Nurses",
    text: "Receive clear tasks directly from doctors.",
    points: [
      "See each task with time and instructions",
      "Accept or decline requests",
      "Mark tasks as done",
      "Know which patient you are helping",
    ],
  },
];

const STEPS = [
  {
    title: "Create an account",
    text: "Patients join instantly. Doctors and nurses are approved by the admin.",
  },
  {
    title: "Book a doctor",
    text: "Choose a doctor, a date and a free time slot.",
  },
  {
    title: "Get cared for",
    text: "The doctor accepts, and can book a nurse to assist.",
  },
  {
    title: "Keep your records",
    text: "Diagnoses and prescriptions are saved in your account.",
  },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="lp">
      {/* NAVBAR */}
      <nav className="lp-nav">
        <div className="lp-container">
          <div
            className="lp-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            ✚{" "}
            <div>
              Nova<span>Care</span>
            </div>
          </div>
          <div className="lp-nav-links">
            <a href="#features">Features</a>
            <a href="#how">How it works</a>
            <button
              className="lp-btn lp-btn-outline lp-btn-sm"
              onClick={() => navigate("/login")}
            >
              Login
            </button>
            <button
              className="lp-btn lp-btn-primary lp-btn-sm"
              onClick={() => navigate("/register")}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="lp-hero">
        <div className="lp-container">
          <div>
            <span className="lp-eyebrow">HEALTHCARE MADE SIMPLE</span>
            <h1>
              One place for <span>patients, doctors</span> and nurses.
            </h1>
            <p>
              NovaCare connects the whole care team. Book appointments, manage
              consultations, assign nursing tasks and keep medical records
              organized.
            </p>
            <div className="lp-hero-actions">
              <button
                className="lp-btn lp-btn-primary"
                onClick={() => navigate("/register")}
              >
                Create an account
              </button>
              <button
                className="lp-btn lp-btn-outline"
                onClick={() => navigate("/login")}
              >
                Login
              </button>
            </div>
          </div>

          <div className="lp-hero-card">
            <h4>HOW A VISIT FLOWS</h4>
            <div className="lp-flow-row">
              <div className="lp-dot">1</div>
              <div>
                <b>Patient books a doctor</b>
                <small>Pick a day and a free slot</small>
              </div>
            </div>
            <div className="lp-flow-row">
              <div className="lp-dot">2</div>
              <div>
                <b>Doctor accepts</b>
                <small>And books a nurse if needed</small>
              </div>
            </div>
            <div className="lp-flow-row">
              <div className="lp-dot">3</div>
              <div>
                <b>Nurse supports</b>
                <small>Follows the doctor's instructions</small>
              </div>
            </div>
            <div className="lp-flow-row">
              <div className="lp-dot">4</div>
              <div>
                <b>Record saved</b>
                <small>Prescription available to the patient</small>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* FEATURES */}
      <section className="lp-section" id="features">
        <div className="lp-container">
          <div className="lp-head">
            <span className="lp-eyebrow">FEATURES</span>
            <h2>Built for every role</h2>
            <p>
              Each user gets a workspace designed for what they actually do.
            </p>
          </div>
          <div className="lp-grid-3">
            {FEATURES.map((f) => (
              <div className="lp-card" key={f.title}>
                <div className="lp-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
                <ul>
                  {f.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="lp-section alt" id="how">
        <div className="lp-container">
          <div className="lp-head">
            <span className="lp-eyebrow">HOW IT WORKS</span>
            <h2>From booking to follow-up</h2>
            <p>A simple flow that keeps everyone on the same page.</p>
          </div>
          <div className="lp-grid-4">
            {STEPS.map((s, i) => (
              <div className="lp-step" key={s.title}>
                <div className="lp-dot">{i + 1}</div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* EXTRA */}
      <section className="lp-section">
        <div className="lp-container">
          <div className="lp-grid-3">
            <div className="lp-card">
              <div className="lp-icon">
                <Users size={24} />
              </div>
              <h3>Front desk</h3>
              <p>
                Receptionists see today's appointments and check patients in.
              </p>
            </div>
            <div className="lp-card">
              <div className="lp-icon">
                <FileText size={24} />
              </div>
              <h3>Medical records</h3>
              <p>
                Diagnoses and prescriptions are stored and visible to the
                patient.
              </p>
            </div>
            <div className="lp-card">
              <div className="lp-icon">
                <ShieldCheck size={24} />
              </div>
              <h3>Verified professionals</h3>
              <p>
                Doctors and nurses must be approved by an admin before they can
                work.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta">
        <div className="lp-container">
          <h2>Ready to get started?</h2>
          <p>Join NovaCare and manage your care in one place.</p>
          <button
            className="lp-btn lp-btn-primary"
            onClick={() => navigate("/register")}
          >
            Create your account
          </button>
        </div>
      </section>

      <footer className="lp-footer">
        © {new Date().getFullYear()} NovaCare. All rights reserved.
      </footer>
    </div>
  );
}
