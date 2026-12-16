import { useEffect, useState } from "react";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";

const getToday = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

const statusLabels = {
  pending: "Pending",
  confirmed: "Accepted",
  completed: "Done",
  cancelled: "Cancelled",
};

const TASK_SUGGESTIONS = [
  "Check vital signs",
  "Blood draw",
  "Injection / IV",
  "Wound dressing",
  "Prepare the patient",
  "Assist during consultation",
];

export default function NurseBookings() {
  const today = getToday();

  const [nurses, setNurses] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [nurseId, setNurseId] = useState("");
  const [search, setSearch] = useState("");
  const [date, setDate] = useState(today);
  const [duration, setDuration] = useState(30);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slot, setSlot] = useState("");
  const [task, setTask] = useState("");
  const [instructions, setInstructions] = useState("");
  const [appointmentId, setAppointmentId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = () =>
    api
      .get("/nurse-requests/mine")
      .then(({ data }) => setRequests(data.requests))
      .catch(() => setError("Unable to load your nurse requests."));

  useEffect(() => {
    Promise.all([
      api
        .get("/nurse-requests/nurses")
        .then(({ data }) => setNurses(data.nurses)),
      loadRequests(),
      api
        .get("/appointments/mine")
        .then(({ data }) =>
          setAppointments(
            data.appointments.filter((a) => a.status !== "cancelled"),
          ),
        ),
    ])
      .catch(() => setError("Unable to load nurses."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!nurseId || !date) return;

    const loadSlots = async () => {
      setLoadingSlots(true);
      setSlot("");

      try {
        const { data } = await api.get(
          `/nurse-requests/nurses/${nurseId}/availability`,
          { params: { date, duration } },
        );
        setSlots(data.available);
      } catch {
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };

    loadSlots();
  }, [nurseId, date, duration, refreshKey]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!slot) return setError("Please select a time slot.");

    setSaving(true);

    try {
      await api.post("/nurse-requests", {
        nurseId,
        date,
        startTime: slot,
        duration,
        task,
        instructions,
        appointmentId: appointmentId || undefined,
      });

      setSuccess(
        "Nurse booked. She/he will see the request and can accept it.",
      );
      setTask("");
      setInstructions("");
      setAppointmentId("");
      setSlot("");
      setRefreshKey((k) => k + 1);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed.");
    } finally {
      setSaving(false);
    }
  };

  const cancelRequest = async (id) => {
    if (!window.confirm("Cancel this nurse request?")) return;

    setError("");
    setSuccess("");

    try {
      await api.patch(`/nurse-requests/${id}/status`, { status: "cancelled" });
      setSuccess("Request cancelled.");
      setRefreshKey((k) => k + 1);
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel.");
    }
  };

  const filteredNurses = nurses.filter(
    (n) =>
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      (n.specialty || "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <DashboardLayout
      eyebrow="PROFESSIONAL WORKSPACE"
      title="Book a Nurse"
      subtitle="Choose a nurse, a time, and tell them what you need."
    >
      {success && <div className="auth-alert-success">{success}</div>}
      {error && <div className="auth-alert-error">{error}</div>}

      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          <h2 style={{ margin: "5px 0 15px" }}>1. Choose a nurse</h2>

          <div className="filter-bar">
            <input
              type="text"
              className="filter-input"
              placeholder="Search by name or specialty..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredNurses.length === 0 ? (
            <p style={{ color: "var(--text-muted)", marginBottom: "25px" }}>
              No nurses available.
            </p>
          ) : (
            <div className="pro-grid" style={{ marginBottom: "25px" }}>
              {filteredNurses.map((n) => (
                <div
                  key={n._id}
                  className="card"
                  onClick={() => setNurseId(n._id)}
                  style={{
                    cursor: "pointer",
                    border:
                      nurseId === n._id
                        ? "2px solid var(--turquoise-dark)"
                        : "2px solid transparent",
                  }}
                >
                  <div className="pro-header">
                    <div className="pro-avatar">
                      {n.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="pro-info">
                      <h3>{n.name}</h3>
                      <span className="pro-role">nurse</span>
                    </div>
                  </div>
                  <div className="pro-details">
                    <p>
                      <strong>Specialty:</strong>{" "}
                      {n.specialty || n.qualification || "General"}
                    </p>
                    <p>
                      <strong>Experience:</strong> {n.yearsExperience || 0}{" "}
                      years
                    </p>
                    <p>
                      <strong>Location:</strong> {n.city || "Not specified"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {nurseId && (
            <div className="card" style={{ marginBottom: "30px" }}>
              <h2 style={{ marginBottom: "15px" }}>2. Time and task</h2>

              <form onSubmit={handleSubmit}>
                <div className="input-wrapper">
                  <label>Date</label>
                  <input
                    type="date"
                    value={date}
                    min={today}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="input-wrapper">
                  <label>Duration</label>
                  <select
                    className="filter-select"
                    style={{ width: "100%" }}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                  >
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1 hour 30</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>

                <div className="input-wrapper">
                  <label>Start time</label>
                  {loadingSlots ? (
                    <p style={{ fontSize: "13px" }}>Loading slots...</p>
                  ) : slots.length === 0 ? (
                    <p style={{ fontSize: "13px", color: "salmon" }}>
                      No free slots on this date.
                    </p>
                  ) : (
                    <div className="slots-grid">
                      {slots.map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSlot(time)}
                          className={`time-slot ${slot === time ? "selected" : ""}`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="input-wrapper">
                  <label>Task *</label>
                  <input
                    required
                    list="nurse-task-list"
                    maxLength={120}
                    value={task}
                    onChange={(e) => setTask(e.target.value)}
                    placeholder="e.g. Check vital signs"
                  />
                  <datalist id="nurse-task-list">
                    {TASK_SUGGESTIONS.map((t) => (
                      <option key={t} value={t} />
                    ))}
                  </datalist>
                </div>

                <div className="input-wrapper">
                  <label>Instructions (Optional)</label>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Anything the nurse should know or prepare..."
                  />
                </div>

                <div className="input-wrapper">
                  <label>For which patient appointment? (Optional)</label>
                  <select
                    className="filter-select"
                    style={{ width: "100%" }}
                    value={appointmentId}
                    onChange={(e) => setAppointmentId(e.target.value)}
                  >
                    <option value="">None</option>
                    {appointments.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.patient?.name} - {a.date} {a.startTime}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={saving || !slot}
                >
                  {saving ? "Booking..." : "Book Nurse"}
                </button>
              </form>
            </div>
          )}

          <h2 style={{ margin: "5px 0 15px" }}>My nurse requests</h2>

          {requests.length === 0 ? (
            <div className="card" style={{ textAlign: "center" }}>
              <p>You haven't booked any nurse yet.</p>
            </div>
          ) : (
            <div className="appt-list">
              {requests.map((r) => (
                <div key={r._id} className="card appt-card">
                  <div className="appt-left">
                    <div className="appt-time-box">
                      <h4>
                        {r.startTime} - {r.endTime}
                      </h4>
                      <span>{r.date}</span>
                    </div>
                    <div className="appt-details">
                      <h3>{r.task}</h3>
                      <p>
                        Nurse: {r.nurse?.name}
                        {r.appointment?.patient?.name
                          ? ` • Patient: ${r.appointment.patient.name}`
                          : ""}
                      </p>
                      <span className={`status-badge ${r.status}`}>
                        {statusLabels[r.status]}
                      </span>
                    </div>
                  </div>
                  <div>
                    {["pending", "confirmed"].includes(r.status) && (
                      <button
                        className="action-btn-cancel"
                        onClick={() => cancelRequest(r._id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
