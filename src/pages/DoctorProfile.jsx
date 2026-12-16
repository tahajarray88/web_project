import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import LogoutButton from "../components/LogoutButton";

export default function DoctorProfile() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pro, setPro] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [reason, setReason] = useState("");
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data } = await api.get(`/doctors/${id}`);
        setPro(data.professional);
      } catch (err) {
        setError("Unable to load professional profile.");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, [id]);

  useEffect(() => {
    if (!date) return;
    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSelectedSlot("");
        const { data } = await api.get(
          `/doctors/${id}/availability?date=${date}`,
        );
        setSlots(data.available);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSlots(false);
      }
    };
    loadSlots();
  }, [date, id]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedSlot) return setError("Please select a time slot.");

    setError("");
    setSuccess("");
    setBooking(true);

    try {
      await api.post("/appointments", {
        professionalId: id,
        date,
        startTime: selectedSlot,
        reason,
      });
      setSuccess("Appointment booked successfully!");
      setTimeout(() => navigate("/appointments"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed.");
    } finally {
      setBooking(false);
    }
  };

  if (loading)
    return (
      <div className="placeholder-page">
        <p>Loading...</p>
      </div>
    );
  if (error && !pro)
    return (
      <div className="placeholder-page">
        <p style={{ color: "salmon" }}>{error}</p>
      </div>
    );

  // Add "Dr." only for doctors whose name doesn't already start with it
  let displayName = pro.name;
  if (pro.role === "doctor" && !pro.name.startsWith("Dr")) {
    displayName = "Dr. " + pro.name;
  }

  return (
    <div className="placeholder-page">
      <div className="dashboard-placeholder-header page-container">
        <div>
          <span className="eyebrow">PROFESSIONAL PROFILE</span>
          <h1>{displayName}</h1>
          <p style={{ textTransform: "capitalize" }}>
            {pro.role} • {pro.specialty || pro.qualification}
          </p>
        </div>
        <div style={{ display: "flex", gap: "15px" }}>
          <Link to="/doctors" className="back-link">
            Back to Directory
          </Link>
          <LogoutButton />
        </div>
      </div>

      <div className="page-container profile-layout">
        <div className="card">
          <h2>About</h2>
          <p
            style={{
              marginTop: "15px",
              color: "var(--text-secondary)",
              lineHeight: "1.7",
            }}
          >
            {pro.name} is a dedicated {pro.role} based in{" "}
            {pro.city || "the clinic"}. They have {pro.yearsExperience} years of
            experience.
          </p>

          <div className="info-box">
            <p>
              <strong>Clinic:</strong> {pro.clinic || "NovaCare Center"}
            </p>
            <p>
              <strong>License:</strong> {pro.licenseNumber}
            </p>
            <p style={{ marginBottom: 0 }}>
              <strong>Email:</strong> {pro.email}
            </p>
          </div>
        </div>

        <div className="card">
          <h2>Book Appointment</h2>

          {success && (
            <div
              className="auth-alert auth-alert-success"
              style={{ marginTop: "15px" }}
            >
              {success}
            </div>
          )}
          {error && (
            <div
              className="auth-alert auth-alert-error"
              style={{ marginTop: "15px" }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleBook} style={{ marginTop: "20px" }}>
            <div className="input-wrapper">
              <label>Select Date</label>
              <input
                type="date"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="input-wrapper">
              <label>Available Time Slots</label>
              {loadingSlots ? (
                <p style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                  Loading slots...
                </p>
              ) : slots.length === 0 ? (
                <p style={{ fontSize: "13px", color: "salmon" }}>
                  No slots available on this date.
                </p>
              ) : (
                <div className="slots-grid">
                  {slots.map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setSelectedSlot(time)}
                      className={`time-slot ${selectedSlot === time ? "selected" : ""}`}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="input-wrapper">
              <label>Reason for visit (Optional)</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly describe your symptoms..."
                rows={3}
              />
            </div>

            <button
              type="submit"
              className="primary-button"
              disabled={booking || !selectedSlot}
            >
              {booking ? "Booking..." : "Confirm Appointment"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
