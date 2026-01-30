import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface AdminRouteProps {
  children: React.ReactNode;
}

/**
 * AdminRoute component - Protects routes that require admin access
 * Redirects non-admin users to the access denied page
 * Shows loading state while checking authentication
 */
export function AdminRoute({ children }: AdminRouteProps) {
  const { user, loading } = useAuth();

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-[#030304] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#FF2D92]/30 border-t-[#FF2D92] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#8b8b9e]">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to sign-in if not authenticated
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  // Redirect to access denied if not admin
  if (user.role !== 'admin') {
    return <Navigate to="/access-denied" replace />;
  }

  // Render children if user is admin
  return <>{children}</>;
}
