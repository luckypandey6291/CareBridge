import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoleGuard({ allowedRoles, children }) {
  const { appUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="flex items-center space-x-3 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-2xl">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-slate-300">Checking Role Permissions...</span>
        </div>
      </div>
    );
  }

  if (!appUser) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(appUser.role)) {
    // Redirect user to their own role dashboard if trying to access unauthorized area
    if (appUser.role === 'PATIENT') return <Navigate to="/patient/dashboard" replace />;
    if (appUser.role === 'PROVIDER') return <Navigate to="/provider/dashboard" replace />;
    if (appUser.role === 'CLINIC_ADMIN') return <Navigate to="/admin/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }

  return children;
}
