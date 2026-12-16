import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import DashboardLayout from "../components/DashboardLayout";

export default function Doctors() {
  const navigate = useNavigate();
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    api
      .get("/doctors")
      .then(({ data }) => setProfessionals(data.professionals))
      .catch(() => setError("Unable to load doctors."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = professionals.filter((pro) => {
    const matchesSearch =
      pro.name.toLowerCase().includes(search.toLowerCase()) ||
      (pro.specialty &&
        pro.specialty.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  return (
    <DashboardLayout
      eyebrow="DIRECTORY"
      title="Find a Doctor"
      subtitle="Search our network of verified doctors."
    >
      <div className="filter-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or specialty..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <div className="auth-alert-error">{error}</div>}
      {loading ? (
        <p style={{ color: "#64748b" }}>Loading directory...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: "#64748b" }}>No doctors found.</p>
      ) : (
        <div className="pro-grid">
          {filtered.map((pro) => (
            <div
              key={pro._id}
              className="card"
              style={{ display: "flex", flexDirection: "column" }}
            >
              <div className="pro-header">
                <div className="pro-avatar">
                  {pro.name.charAt(0).toUpperCase()}
                </div>
                <div className="pro-info">
                  <h3>{pro.name}</h3>
                  <span className="pro-role">{pro.role}</span>
                </div>
              </div>
              <div className="pro-details">
                <p>
                  <strong>Specialty:</strong>{" "}
                  {pro.specialty || pro.qualification || "General"}
                </p>
                <p>
                  <strong>Location:</strong> {pro.city || "Not specified"}
                </p>
              </div>
              <button
                onClick={() => navigate(`/doctors/${pro._id}`)}
                className="btn-primary"
                style={{ marginTop: "auto", width: "100%" }}
              >
                View & Book
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
