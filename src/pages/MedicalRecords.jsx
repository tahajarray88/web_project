import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/DashboardLayout";

export default function MedicalRecords() {
  const { user } = useAuth();
  const isStaff = user?.role === "doctor";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // patient -> my own records, doctor -> records I wrote
    const url = isStaff ? "/records/written" : "/records/mine";

    api
      .get(url)
      .then(({ data }) => setRecords(data.records))
      .catch(() => setError("Unable to load medical records."))
      .finally(() => setLoading(false));
  }, [isStaff]);

  return (
    <DashboardLayout
      eyebrow={isStaff ? "PROFESSIONAL WORKSPACE" : "MY HEALTH"}
      title="Medical Records"
      subtitle={
        isStaff
          ? "Diagnoses and prescriptions you have written."
          : "Your complete health history."
      }
    >
      {error && <div className="auth-alert-error">{error}</div>}

      {loading ? (
        <p>Loading records...</p>
      ) : records.length === 0 ? (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>No records found</h2>
          <p>
            {isStaff
              ? "Records you write for your patients will appear here."
              : "Your medical history will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid-2">
          {records.map((record) => (
            <div key={record._id} className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "15px",
                }}
              >
                <div>
                  <h2 style={{ fontSize: "1.1rem" }}>{record.diagnosis}</h2>
                  <p>
                    {isStaff
                      ? `Patient: ${record.patient?.name}`
                      : `Written by ${record.doctor?.name}`}
                  </p>
                </div>
                <span
                  style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}
                >
                  {new Date(record.createdAt).toLocaleDateString()}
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
                  style={{
                    fontSize: "0.85rem",
                    color: "var(--turquoise-dark)",
                    display: "block",
                    marginBottom: "5px",
                  }}
                >
                  PRESCRIPTION
                </strong>
                <p
                  style={{
                    margin: 0,
                    color: "var(--navy)",
                    fontSize: "0.95rem",
                  }}
                >
                  {record.prescription}
                </p>
              </div>

              {record.notes && (
                <p style={{ margin: 0, fontSize: "0.9rem" }}>
                  <strong>Notes:</strong> {record.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
