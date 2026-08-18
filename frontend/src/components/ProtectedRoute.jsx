import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { appUser, firebaseUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <div className="flex items-center space-x-3 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-2xl">
          <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium text-slate-300">Resolving CareBridge Authentication...</span>
        </div>
      </div>
    );
  }

  if (!appUser && !firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
