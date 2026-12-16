import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "../styles/admin.css";

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadApplications = async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/admin/applications/pending");
      setApplications(data.applications);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  const processApplication = async (id, action) => {
    const confirmed = window.confirm(
      action === "approve"
        ? "Approve this professional application?"
        : "Reject this professional application?",
    );

    if (!confirmed) return;

    try {
      setProcessingId(id);
      setError("");
      setSuccess("");

      await api.patch(`/admin/applications/${id}/${action}`);

      setApplications((previous) =>
        previous.filter((application) => application._id !== id),
      );

      setSuccess(
        action === "approve"
          ? "Professional approved successfully."
          : "Application rejected successfully.",
      );
    } catch (err) {
      setError(err.response?.data?.message || "Action failed.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-icon">✚</span>
          <span>NovaCare</span>
        </div>

        <div className="admin-menu-label">WORKSPACE</div>

        <div className="admin-menu-item active">
          <span>▦</span>
          Overview
        </div>

        <div className="admin-menu-item">
          <span>♙</span>
          Applications
          <span className="admin-menu-count">{applications.length}</span>
        </div>

        <div className="admin-sidebar-bottom">
          <div className="admin-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "A"}
          </div>

          <div className="admin-user-info">
            <strong>{user?.name || "Administrator"}</strong>
            <span>System Admin</span>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            ↪
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">NOVACARE / ADMINISTRATION</span>
            <h1>Dashboard Overview</h1>
            <p>Manage professional applications and platform access.</p>
          </div>

          <button
            className="admin-refresh"
            onClick={loadApplications}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </header>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Pending Applications</span>
              <span className="stat-icon turquoise">◷</span>
            </div>
            <strong>{applications.length}</strong>
            <small>Awaiting your review</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Doctors & Nurses</span>
              <span className="stat-icon blue">♙</span>
            </div>
            <strong>{applications.length}</strong>
            <small>Currently awaiting verification</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-top">
              <span>Platform Status</span>
              <span className="stat-icon green">●</span>
            </div>
            <strong className="admin-online">Operational</strong>
            <small>NovaCare administration</small>
          </article>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-header">
            <div>
              <span className="admin-eyebrow">VERIFICATION CENTER</span>
              <h2>Professional Applications</h2>
              <p>Review and verify new healthcare professionals.</p>
            </div>

            <span className="pending-badge">{applications.length} pending</span>
          </div>

          {success && <div className="admin-alert success">{success}</div>}
          {error && <div className="admin-alert error">{error}</div>}

          {loading ? (
            <div className="admin-empty">
              <div className="admin-loader" />
              <p>Loading applications...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="admin-empty">
              <div className="admin-empty-icon">✓</div>
              <h3>All caught up!</h3>
              <p>No pending professional applications.</p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>PROFESSIONAL</th>
                    <th>ROLE</th>
                    <th>LICENSE</th>
                    <th>LOCATION</th>
                    <th>EXPERIENCE</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {applications.map((application) => (
                    <tr key={application._id}>
                      <td>
                        <div className="admin-professional">
                          <div className="professional-avatar">
                            {application.user?.name?.charAt(0)?.toUpperCase() ||
                              "P"}
                          </div>
                          <div>
                            <strong>
                              {application.user?.name || "Unknown"}
                            </strong>
                            <span>{application.user?.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`role-badge ${application.professionalRole}`}
                        >
                          {application.professionalRole}
                        </span>
                        <div className="admin-sub-detail">
                          {application.specialty || application.qualification}
                        </div>
                      </td>

                      <td>
                        <span className="license-number">
                          {application.licenseNumber}
                        </span>
                      </td>

                      <td>
                        {application.user?.city || "—"}
                        <div className="admin-sub-detail">
                          {application.user?.country || ""}
                        </div>
                      </td>

                      <td>{application.yearsExperience} years</td>

                      <td>
                        <div className="admin-actions">
                          <button
                            className="approve-btn"
                            disabled={processingId === application._id}
                            onClick={() =>
                              processApplication(application._id, "approve")
                            }
                          >
                            {processingId === application._id
                              ? "..."
                              : "Approve"}
                          </button>

                          <button
                            className="reject-btn"
                            disabled={processingId === application._id}
                            onClick={() =>
                              processApplication(application._id, "reject")
                            }
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-footer">
          <span>© 2026 NovaCare Healthcare Platform</span>
          <span>Secure Administration Panel</span>
        </footer>
      </main>
    </div>
  );
}
