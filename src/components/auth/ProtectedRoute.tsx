import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Permission } from '@/types';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: keyof Permission;
}

export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const { user, hasPermission } = useAuth();
  const location = useLocation();

  // If user is not logged in, redirect to appropriate login page
  if (!user) {
    // Admin routes should redirect to admin login
    if (location.pathname.startsWith('/admin')) {
      return <Navigate to="/admin/login" replace />;
    }
    // Other protected routes redirect to regular sign in
    return <Navigate to="/signin" replace />;
  }

  // Check for required permissions
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return <Navigate to="/admin/access-denied" replace />;
  }

  return <>{children}</>;
}
