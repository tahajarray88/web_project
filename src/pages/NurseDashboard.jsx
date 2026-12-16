import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";

const statusLabels = {
  pending: "Pending",
  confirmed: "Accepted",
  completed: "Done",
  cancelled: "Cancelled",
};

const doctorName = (name = "") =>
  name.startsWith("Dr") ? name : `Dr. ${name}`;

function TaskCard({ req, children }) {
  const patient = req.appointment?.patient?.name;

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: "1.1rem", marginBottom: "5px" }}>
            {req.task}
          </h2>
          <p style={{ fontSize: "0.85rem", marginBottom: "10px" }}>
            Requested by <strong>{doctorName(req.doctor?.name)}</strong>
          </p>
        </div>
        <span className={`status-badge ${req.status}`}>
          {statusLabels[req.status]}
        </span>
      </div>

      <div
        style={{
          background: "#f4f7f9",
          padding: "15px",
          borderRadius: "10px",
          marginBottom: "15px",
        }}
      >
        <strong
          style={{ display: "block", fontSize: "1.2rem", color: "var(--navy)" }}
        >
          {req.startTime} - {req.endTime}
        </strong>
        <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
          {req.date}
        </span>
      </div>

      {patient && (
        <p style={{ fontSize: "0.9rem", marginBottom: "8px" }}>
          <strong>Patient:</strong> {patient}
        </p>
      )}
      {req.instructions && (
        <p style={{ fontSize: "0.9rem", marginBottom: "15px" }}>
          <strong>Instructions:</strong> {req.instructions}
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {children}
      </div>
    </div>
  );
}

export default function NurseDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/nurse-requests/mine")
      .then(({ data }) => setRequests(data.requests))
      .catch(() => setError("Unable to load your tasks."))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = (id, status, message) => {
    setError("");
    setSuccess("");

    api
      .patch(`/nurse-requests/${id}/status`, { status })
      .then(({ data }) => {
        setRequests((prev) =>
          prev.map((r) => (r._id === id ? data.request : r)),
        );
        setSuccess(message);
      })
      .catch((err) =>
        setError(err.response?.data?.message || "Failed to update the task."),
      );
  };

  const pending = requests.filter((r) => r.status === "pending");
  const confirmed = requests.filter((r) => r.status === "confirmed");
  const done = requests.filter((r) => r.status === "completed");

  const section = (title, list, empty, buttons) => (
    <>
      <h2 style={{ margin: "5px 0 15px" }}>
        {title} ({list.length})
      </h2>
      {list.length === 0 ? (
        <p style={{ color: "var(--text-muted)", marginBottom: "25px" }}>
          {empty}
        </p>
      ) : (
        <div className="grid-3" style={{ marginBottom: "25px" }}>
          {list.map((r) => (
            <TaskCard key={r._id} req={r}>
              {buttons && buttons(r)}
            </TaskCard>
          ))}
        </div>
      )}
    </>
  );

  return (
    <DashboardLayout
      eyebrow="NURSE WORKSPACE"
      title={`Good day, ${user?.name || ""}`}
      subtitle="Tasks that doctors have booked you for."
    >
      {success && <div className="auth-alert-success">{success}</div>}
      {error && <div className="auth-alert-error">{error}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          {section("New requests", pending, "No pending requests.", (r) => (
            <>
              <button
                className="btn-primary"
                style={{ width: "100%", padding: "10px" }}
                onClick={() =>
                  updateStatus(r._id, "confirmed", "Task accepted.")
                }
              >
                Accept
              </button>
              <button
                className="btn-outline"
                style={{ width: "100%", padding: "10px" }}
                onClick={() =>
                  updateStatus(r._id, "cancelled", "Task declined.")
                }
              >
                Decline
              </button>
            </>
          ))}

          {section("Accepted tasks", confirmed, "No accepted tasks.", (r) => (
            <>
              <button
                className="btn-primary"
                style={{ width: "100%", padding: "10px" }}
                onClick={() =>
                  updateStatus(r._id, "completed", "Task marked as done.")
                }
              >
                Mark as done
              </button>
              <button
                className="btn-outline"
                style={{ width: "100%", padding: "10px" }}
                onClick={() =>
                  updateStatus(r._id, "cancelled", "Task cancelled.")
                }
              >
                Cancel
              </button>
            </>
          ))}

          {section("Done", done, "No completed tasks yet.")}
        </>
      )}
    </DashboardLayout>
  );
}
