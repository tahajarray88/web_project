import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";

export default function ReceptionDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [processingId, setProcessingId] = useState(null);

  const loadSchedule = async (showLoading = false) => {
    try {
      if (showLoading) {
        setLoading(true);
      }

      setError("");

      const { data } = await api.get("/reception/daily");

      setAppointments(data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load today's appointments.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule(true);
  }, []);

  const handleCheckIn = async (id) => {
    try {
      setProcessingId(id);
      setError("");
      setSuccess("");

      await api.patch(`/reception/${id}/checkin`);

      setSuccess("Patient checked in successfully.");

      await loadSchedule();
    } catch (err) {
      setError(
        err.response?.data?.message || "Check-in failed. Please try again.",
      );
    } finally {
      setProcessingId(null);
    }
  };

  const checkedInCount = appointments.filter((appt) =>
    Boolean(appt.checkedInAt),
  ).length;

  const waitingCount = appointments.filter(
    (appt) => appt.status === "confirmed" && !appt.checkedInAt,
  ).length;

  return (
    <DashboardLayout
      eyebrow="RECEPTION"
      title="Front Desk"
      subtitle="Manage today's arrivals."
    >
      {/* Daily statistics */}
      <div className="admin-stats">
        <article className="admin-stat-card">
          <div className="admin-stat-top">
            <span>Today's Appointments</span>
          </div>
          <strong>{appointments.length}</strong>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-top">
            <span>Waiting for Check-in</span>
          </div>
          <strong>{waitingCount}</strong>
        </article>

        <article className="admin-stat-card">
          <div className="admin-stat-top">
            <span>Checked In</span>
          </div>
          <strong>{checkedInCount}</strong>
        </article>
      </div>

      {/* Feedback messages */}
      {success && <div className="admin-alert success">{success}</div>}

      {error && <div className="admin-alert error">{error}</div>}

      {/* Appointments */}
      {loading ? (
        <p>Loading today's appointments...</p>
      ) : appointments.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>No appointments today</h2>
          <p>There are no appointments scheduled for today.</p>
        </div>
      ) : (
        <div className="appt-list">
          {appointments.map((appt) => (
            <div key={appt._id} className="card appt-card">
              <div className="appt-left">
                <div className="appt-time-box">
                  <h4>{appt.startTime}</h4>
                  <small>{appt.endTime}</small>
                </div>

                <div className="appt-details">
                  <h3>{appt.patient?.name || "Unknown patient"}</h3>

                  <p>
                    With {appt.professional?.name || "Unknown professional"}
                  </p>

                  <span className={`status-badge ${appt.status}`}>
                    {appt.status}
                  </span>

                  {appt.checkedInAt && (
                    <p className="checkin-info">
                      Checked in:{" "}
                      {new Date(appt.checkedInAt).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZone: "Africa/Tunis",
                      })}
                    </p>
                  )}
                </div>
              </div>

              <div>
                {appt.status === "confirmed" && !appt.checkedInAt ? (
                  <button
                    className="btn-primary"
                    disabled={processingId === appt._id}
                    onClick={() => handleCheckIn(appt._id)}
                  >
                    {processingId === appt._id ? "Checking in..." : "Check In"}
                  </button>
                ) : appt.checkedInAt ? (
                  <span className="status-badge completed">Checked In</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
