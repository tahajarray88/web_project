import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";
import { useNavigate } from "react-router-dom";

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    api
      .get("/appointments/mine")
      .then(({ data }) => setAppointments(data.appointments))
      .catch(console.error)
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
  }, []);

  // Pending or accepted appointments can be cancelled
  const cancel = async (id) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await api.patch(`/appointments/${id}/cancel`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel.");
    }
  };

  // Completed appointments can be deleted from the history
  const remove = async (id) => {
    if (!window.confirm("Delete this appointment from your history?")) return;
    try {
      await api.delete(`/appointments/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete.");
    }
  };

  return (
    <DashboardLayout
      eyebrow="MY HEALTH"
      title="My Appointments"
      subtitle="Manage your upcoming and past visits."
    >
      <div style={{ marginBottom: "25px" }}>
        <button className="btn-primary" onClick={() => navigate("/doctors")}>
          Book New Appointment
        </button>
      </div>
      {loading ? (
        <p style={{ color: "#64748b" }}>Loading appointments...</p>
      ) : appointments.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>No appointments yet</h2>
          <p>You haven't booked any visits.</p>
        </div>
      ) : (
        <div className="appt-list">
          {appointments.map((appt) => (
            <div key={appt._id} className="card appt-card">
              <div className="appt-left">
                <div className="appt-time-box">
                  <h4>{appt.startTime}</h4>
                  <span>{appt.date}</span>
                </div>
                <div className="appt-details">
                  <h3>{appt.professional?.name}</h3>
                  <p>
                    {appt.professionalRole} •{" "}
                    {appt.professional?.specialty || "General"}
                  </p>
                  <span className={`status-badge ${appt.status}`}>
                    {appt.status}
                  </span>
                </div>
              </div>
              <div>
                {(appt.status === "pending" || appt.status === "confirmed") && (
                  <button
                    className="action-btn-cancel"
                    onClick={() => cancel(appt._id)}
                  >
                    Cancel
                  </button>
                )}
                {appt.status === "completed" && (
                  <button
                    className="action-btn-cancel"
                    onClick={() => remove(appt._id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
