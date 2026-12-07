import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { homePathFor, useAuth } from "../context/AuthContext";

// Only lets in logged-in users, optionally restricted to certain roles.
function ProtectedRoute({ roles, children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <div className="sa-center-screen">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace />;
  return children;
}

export default ProtectedRoute;
