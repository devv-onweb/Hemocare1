import React from 'react';
import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import { Role } from '../types/index.js';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  requireSuperuser?: boolean;
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  requireSuperuser = false,
  children,
}) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-rose-600" />
        <p className="text-sm font-medium text-slate-500">Authenticating session...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const fallbackTarget = user.is_superuser
    ? '/superuser/dashboard'
    : user.role === 'DOCTOR'
    ? '/doctor/dashboard'
    : user.role === 'HOSPITAL' || user.role === 'ADMIN'
    ? '/hospital/dashboard'
    : '/patient/dashboard';

  if (requireSuperuser && !user.is_superuser) {
    return <Navigate to={fallbackTarget} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={fallbackTarget} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};

export default ProtectedRoute;
