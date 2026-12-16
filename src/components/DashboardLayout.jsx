import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export default function DashboardLayout({
  children,
  title,
  subtitle,
  eyebrow,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getNavLinks = () => {
    if (user?.role === "patient") {
      return [
        { label: "Overview", path: "/dashboard", icon: "▦" },
        { label: "Find a Doctor", path: "/doctors", icon: "🔍" },
        { label: "My Appointments", path: "/appointments", icon: "📅" },
        { label: "Medical Records", path: "/records", icon: "📄" },
      ];
    }
    if (user?.role === "doctor") {
      return [
        { label: "My Schedule", path: "/doctor-dashboard", icon: "▦" },
        { label: "Book a Nurse", path: "/nurse-bookings", icon: "🩺" },
        { label: "Medical Records", path: "/records", icon: "📄" },
      ];
    }
    if (user?.role === "nurse") {
      return [{ label: "My Tasks", path: "/nurse-dashboard", icon: "▦" }];
    }
    if (user?.role === "receptionist") {
      return [{ label: "Front Desk", path: "/reception", icon: "▦" }];
    }
    if (user?.role === "admin") {
      return [{ label: "Overview", path: "/admin", icon: "▦" }];
    }
    return [];
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span>✚</span>
          <div>
            Nova<span>Care</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {getNavLinks().map((link) => (
            <div
              key={link.label}
              className={`sidebar-link ${window.location.pathname === link.path ? "active" : ""}`}
              onClick={() => navigate(link.path)}
            >
              <span>{link.icon}</span> {link.label}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-avatar">
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </div>
          <div className="sidebar-user">
            <strong>{user?.name}</strong>
            <span>{user?.role}</span>
          </div>
          <button
            className="sidebar-logout"
            onClick={handleLogout}
            title="Logout"
          >
            ↪
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <span className="page-eyebrow">{eyebrow || "NOVACARE PORTAL"}</span>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
        </header>
        {children}
      </main>
    </div>
  );
}
