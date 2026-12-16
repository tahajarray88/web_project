import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Users, Clock, FileText } from "lucide-react";
import api from "../api/axios";

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAppointments = async () => {
      try {
        setError("");

        const { data } = await api.get("/appointments/mine");

        setAppointments(data.appointments || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load your appointments. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadAppointments();
  }, []);

  // Use local calendar dates to avoid UTC date differences.
  const getLocalDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const today = getLocalDateString(new Date());

  const upcomingAppointments = appointments
    .filter((appointment) => {
      const appointmentDate = appointment.date?.split("T")[0];

      return (
        appointmentDate >= today &&
        ["pending", "confirmed"].includes(appointment.status)
      );
    })
    .sort((a, b) => {
      const dateA = `${a.date?.split("T")[0]}T${a.startTime}`;
      const dateB = `${b.date?.split("T")[0]}T${b.startTime}`;

      return dateA.localeCompare(dateB);
    });

  const nextAppointment = upcomingAppointments[0];

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const [year, month, day] = date.split("T")[0].split("-");

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
    ).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const firstName = user?.name?.trim().split(/\s+/)[0] || "Patient";

  return (
    <DashboardLayout
      eyebrow="PATIENT PORTAL"
      title={`Welcome back, ${firstName}!`}
      subtitle="How can we help you today?"
    >
      {/* Dashboard summary cards */}
      <section className="grid-2">
        <div className="card">
          <div className="dashboard-card-icon">
            <CalendarDays size={25} />
          </div>

          <h2>Upcoming Appointments</h2>

          {loading ? (
            <p>Loading your appointments...</p>
          ) : error ? (
            <p>{error}</p>
          ) : (
            <>
              <h3 className="dashboard-stat-number">
                {upcomingAppointments.length}
              </h3>

              <p>
                {upcomingAppointments.length === 1
                  ? "You have one upcoming appointment."
                  : "Your upcoming consultations."}
              </p>
            </>
          )}

          <button
            onClick={() => navigate("/appointments")}
            className="btn-primary"
          >
            View My Appointments
          </button>
        </div>

        <div className="card">
          <div className="dashboard-card-icon">
            <Users size={25} />
          </div>

          <h2>Book an Appointment</h2>

          <p>
            Find doctors and nurses, check their availability, and book your
            next consultation.
          </p>

          <button onClick={() => navigate("/doctors")} className="btn-outline">
            Find Professionals
          </button>
        </div>
      </section>

      {/* Next appointment */}
      <section className="card dashboard-next-appointment">
        <div className="dashboard-section-heading">
          <div>
            <span className="page-eyebrow">YOUR SCHEDULE</span>
            <h2>Next Appointment</h2>
          </div>

          <Clock size={24} />
        </div>

        {loading ? (
          <p>Loading appointment details...</p>
        ) : error ? (
          <p>Appointment details are currently unavailable.</p>
        ) : nextAppointment ? (
          <div className="dashboard-appointment-details">
            <div>
              <span className="dashboard-detail-label">Professional</span>

              <h3>
                {nextAppointment.professional?.name ||
                  "Healthcare professional"}
              </h3>

              <p>{nextAppointment.professionalRole || "Professional"}</p>
            </div>

            <div>
              <span className="dashboard-detail-label">Date</span>
              <strong>{formatDate(nextAppointment.date)}</strong>
            </div>

            <div>
              <span className="dashboard-detail-label">Time</span>
              <strong>
                {nextAppointment.startTime} - {nextAppointment.endTime}
              </strong>
            </div>

            <span className={`status-badge ${nextAppointment.status}`}>
              {nextAppointment.status}
            </span>
          </div>
        ) : (
          <div className="dashboard-no-appointment">
            <FileText size={30} />

            <h3>No upcoming appointments</h3>

            <p>You don't have any upcoming consultations scheduled.</p>

            <button
              className="btn-primary"
              onClick={() => navigate("/doctors")}
            >
              Book an Appointment
            </button>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}
