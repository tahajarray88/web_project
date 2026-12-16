import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";

// Today's date as YYYY-MM-DD in LOCAL time
const getToday = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

const statusLabels = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Done",
  cancelled: "Cancelled",
};

// One appointment card. The buttons are passed as children.
function AppointmentCard({ appt, today, children }) {
  return (
    <div className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "start",
        }}
      >
        <div>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "5px" }}>
            {appt.patient?.name}
          </h2>
          <p style={{ fontSize: "0.85rem", marginBottom: "15px" }}>
            {appt.reason || "General Checkup"}
          </p>
        </div>
        <span className={`status-badge ${appt.status}`}>
          {statusLabels[appt.status]}
        </span>
      </div>

      <div
        style={{
          background: "#f4f7f9",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "20px",
        }}
      >
        <strong
          style={{ display: "block", fontSize: "1.2rem", color: "var(--navy)" }}
        >
          {appt.startTime}
        </strong>
        <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
          {appt.date === today ? "Today" : appt.date}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {children}
      </div>
    </div>
  );
}

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Prescription modal state
  const [activeAppt, setActiveAppt] = useState(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/appointments/mine")
      .then(({ data }) => setAppointments(data.appointments))
      .catch(() => setError("Unable to load your appointments."))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = (id, newStatus, message) => {
    setError("");
    setSuccess("");

    api
      .patch(`/appointments/${id}/status`, { status: newStatus })
      .then(() => {
        setAppointments(
          appointments.map((a) =>
            a._id === id ? { ...a, status: newStatus } : a,
          ),
        );
        setSuccess(message);
      })
      .catch((err) =>
        setError(
          err.response?.data?.message || "Failed to update the appointment.",
        ),
      );
  };

  const handleSaveRecord = (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    api
      .post("/records", {
        patientId: activeAppt.patient?._id,
        appointmentId: activeAppt._id,
        diagnosis,
        prescription,
        notes,
      })
      .then(() => {
        setActiveAppt(null);
        setDiagnosis("");
        setPrescription("");
        setNotes("");
        setSuccess("Medical record saved successfully!");
      })
      .catch(() => setError("Failed to save the record."))
      .finally(() => setSaving(false));
  };

  const today = getToday();
  const pending = appointments.filter((a) => a.status === "pending");
  const confirmed = appointments.filter((a) => a.status === "confirmed");
  const done = appointments.filter((a) => a.status === "completed");

  const name = user?.name || "";
  const displayName =
    user?.role === "doctor" && !name.startsWith("Dr") ? `Dr. ${name}` : name;

  return (
    <DashboardLayout
      eyebrow="PROFESSIONAL WORKSPACE"
      title={`Good day, ${displayName}`}
      subtitle="Manage your appointment requests and consultations."
    >
      {success && <div className="auth-alert-success">{success}</div>}
      {error && <div className="auth-alert-error">{error}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          {/* PENDING REQUESTS */}
          <h2 style={{ margin: "5px 0 15px" }}>
            Pending requests ({pending.length})
          </h2>
          {pending.length === 0 ? (
            <p style={{ color: "var(--text-muted)", marginBottom: "25px" }}>
              No pending requests.
            </p>
          ) : (
            <div className="grid-3" style={{ marginBottom: "25px" }}>
              {pending.map((appt) => (
                <AppointmentCard key={appt._id} appt={appt} today={today}>
                  <button
                    className="btn-primary"
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() =>
                      updateStatus(
                        appt._id,
                        "confirmed",
                        "Appointment accepted. The patient will see it as Confirmed.",
                      )
                    }
                  >
                    Accept
                  </button>
                  <button
                    className="btn-outline"
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() =>
                      updateStatus(
                        appt._id,
                        "cancelled",
                        "Appointment declined.",
                      )
                    }
                  >
                    Decline
                  </button>
                </AppointmentCard>
              ))}
            </div>
          )}

          {/* CONFIRMED */}
          <h2 style={{ margin: "5px 0 15px" }}>
            Confirmed appointments ({confirmed.length})
          </h2>
          {confirmed.length === 0 ? (
            <p style={{ color: "var(--text-muted)", marginBottom: "25px" }}>
              No confirmed appointments.
            </p>
          ) : (
            <div className="grid-3" style={{ marginBottom: "25px" }}>
              {confirmed.map((appt) => (
                <AppointmentCard key={appt._id} appt={appt} today={today}>
                  <button
                    className="btn-primary"
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() =>
                      updateStatus(
                        appt._id,
                        "completed",
                        "Appointment marked as done. The patient will see it as Done.",
                      )
                    }
                  >
                    Mark as done
                  </button>
                  <button
                    className="btn-outline"
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() => setActiveAppt(appt)}
                  >
                    Write Prescription
                  </button>
                </AppointmentCard>
              ))}
            </div>
          )}

          {/* DONE */}
          <h2 style={{ margin: "5px 0 15px" }}>Done ({done.length})</h2>
          {done.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>
              No completed appointments yet.
            </p>
          ) : (
            <div className="grid-3">
              {done.map((appt) => (
                <AppointmentCard key={appt._id} appt={appt} today={today}>
                  <button
                    className="btn-outline"
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() => setActiveAppt(appt)}
                  >
                    Write Prescription
                  </button>
                </AppointmentCard>
              ))}
            </div>
          )}
        </>
      )}

      {/* PRESCRIPTION MODAL */}
      {activeAppt && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(11, 22, 40, 0.8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
            padding: "20px",
          }}
        >
          <div className="card" style={{ width: "100%", maxWidth: "500px" }}>
            <h2 style={{ fontSize: "1.5rem", marginBottom: "5px" }}>
              Write Prescription
            </h2>
            <p style={{ marginBottom: "20px" }}>
              Patient: <strong>{activeAppt.patient?.name}</strong>
            </p>

            <form onSubmit={handleSaveRecord}>
              <div className="input-wrapper">
                <label>Diagnosis *</label>
                <input
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Pharyngitis"
                />
              </div>

              <div className="input-wrapper">
                <label>Prescription (Medications) *</label>
                <textarea
                  required
                  rows={3}
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  placeholder="e.g. Amoxicillin 500mg, 3x daily for 7 days"
                />
              </div>

              <div className="input-wrapper">
                <label>Clinical Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes..."
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "20px" }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ flex: 1 }}
                  onClick={() => setActiveAppt(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ flex: 1 }}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
