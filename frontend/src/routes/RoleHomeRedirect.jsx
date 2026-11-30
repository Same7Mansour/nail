import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

function RoleHomeRedirect() {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (user?.role === "doctor") {
    return <Navigate to="/doctor/dashboard" replace />;
  }

  if (user?.role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Navigate to="/patient/profile" replace />;
}

export default RoleHomeRedirect;
