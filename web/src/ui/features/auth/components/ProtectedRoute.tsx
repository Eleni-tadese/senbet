// src/components/auth/ProtectedRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { hasRole } from "../roles";

/** Needs a sign-in. With allowedRoles, the person must also hold one of those roles. */
export default function ProtectedRoute({ allowedRoles }: { allowedRoles?: string[] }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !hasRole(user, ...allowedRoles)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
