import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoader } from '../components/auth/AuthLoader';
import {
  getDashboardPathForRole,
  getLoginPathForRole,
  isValidUserRole,
  useAuth,
} from '../features/auth/AuthContext';
import type { UserRole } from '../types/auth';

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <AuthLoader />;
  }

  if (!isAuthenticated || !user || !isValidUserRole(user.role)) {
    const loginPath =
      allowedRoles && allowedRoles.length === 1
        ? getLoginPathForRole(allowedRoles[0])
        : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export function RoleGuard({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user, isAuthenticated, isInitializing } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return <AuthLoader />;
  }

  if (!isAuthenticated || !user || !isValidUserRole(user.role)) {
    const loginPath =
      allowedRoles.length === 1 ? getLoginPathForRole(allowedRoles[0]) : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <AuthLoader />;
  }

  if (isAuthenticated && user && isValidUserRole(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
