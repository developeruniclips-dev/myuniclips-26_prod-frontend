// src/components/ProtectedRoutes.jsx
import React from "react";
import { Navigate,useLocation } from "react-router-dom";
import { useAuth } from "../context/temp";

const ProtectedRoute = ({ roles = [], children }) => {
  const location=useLocation();
  const { user } = useAuth();

  if (!user) {
    // user is not logged in
    return <Navigate to={/^\/course\//.test(location.pathname)?`/login?returnTo=${encodeURIComponent(location.pathname+location.search)}`:"/"} replace />;
  }

  // Check if user has at least one of the required roles
  const hasRole = user.roles?.some(role => roles.includes(role));

  if (!hasRole) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
