import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import Dashboard from "./pages/Dashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import NurseDashboard from "./pages/NurseDashboard";
import NurseBookings from "./pages/NurseBookings";
import ReceptionDashboard from "./pages/ReceptionDashboard";
import Doctors from "./pages/Doctors";
import DoctorProfile from "./pages/DoctorProfile";
import MyAppointments from "./pages/MyAppointments";
import MedicalRecords from "./pages/MedicalRecords";

function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role) {
    const allowed = Array.isArray(role) ? role : [role];
    if (!allowed.includes(user.role)) {
      if (user.role === "admin") return <Navigate to="/admin" replace />;
      if (user.role === "receptionist")
        return <Navigate to="/reception" replace />;
      if (user.role === "doctor")
        return <Navigate to="/doctor-dashboard" replace />;
      if (user.role === "nurse")
        return <Navigate to="/nurse-dashboard" replace />;
      return <Navigate to="/dashboard" replace />;
    }
  }
  return children;
}

function AppRoutes() {
  const { user, booting } = useAuth();

  let dashboardPath = "/dashboard";
  if (user?.role === "admin") dashboardPath = "/admin";
  if (user?.role === "doctor") dashboardPath = "/doctor-dashboard";
  if (user?.role === "nurse") dashboardPath = "/nurse-dashboard";
  if (user?.role === "receptionist") dashboardPath = "/reception";

  if (booting)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          color: "#00e5df",
        }}
      >
        Loading NovaCare...
      </div>
    );

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={dashboardPath} replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={dashboardPath} replace /> : <Register />}
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute role="patient">
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors"
        element={
          <ProtectedRoute role="patient">
            <Doctors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors/:id"
        element={
          <ProtectedRoute role="patient">
            <DoctorProfile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute role="patient">
            <MyAppointments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/records"
        element={
          <ProtectedRoute role={["patient", "doctor"]}>
            <MedicalRecords />
          </ProtectedRoute>
        }
      />

      <Route
        path="/doctor-dashboard"
        element={
          <ProtectedRoute role="doctor">
            <DoctorDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/nurse-bookings"
        element={
          <ProtectedRoute role="doctor">
            <NurseBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/nurse-dashboard"
        element={
          <ProtectedRoute role="nurse">
            <NurseDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/reception"
        element={
          <ProtectedRoute role="receptionist">
            <ReceptionDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/"
        element={user ? <Navigate to={dashboardPath} replace /> : <Landing />}
      />
      <Route path="*" element={<Navigate to={dashboardPath} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
