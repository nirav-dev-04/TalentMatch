import { ArrowLeft, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AuthLoader } from '../components/auth/AuthLoader';
import { TalentMatchLogo } from '../components/TalentMatchLogo';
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

/**
 * Role-aware guard for public authentication entry pages (/login, /register,
 * /candidate/login, /recruiter/login, /admin/login, etc.).
 * Never redirects an Admin session to /admin/dashboard when the user asked
 * for Candidate or Recruiter login/registration; instead presents an explicit
 * account-switch confirmation dialog.
 */
export function RoleAuthRoute({ targetRole }: { targetRole?: UserRole }) {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const navigate = useNavigate();
  const [switching, setSwitching] = useState(false);

  if (isInitializing) {
    return <AuthLoader />;
  }

  if (!isAuthenticated || !user || !isValidUserRole(user.role)) {
    return <Outlet />;
  }

  // If the authenticated user already matches the specific portal's auth page they opened,
  // send them straight to their matching dashboard.
  if (targetRole && user.role === targetRole) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  const portalLabel =
    targetRole === 'Candidate'
      ? 'Candidate Portal'
      : targetRole === 'Recruiter'
        ? 'Recruiter Portal'
        : targetRole === 'Admin'
          ? 'Admin Console'
          : 'another account';

  const handleConfirmSwitch = async () => {
    setSwitching(true);
    try {
      await logout();
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F8F6] px-4 py-12 text-[#172B24]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="switch-account-title"
        className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-7 shadow-lg space-y-5"
      >
        <div className="flex items-center justify-between">
          <TalentMatchLogo variant="light" size="sm" />
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
            Active Session
          </span>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 id="switch-account-title" className="font-heading text-lg font-bold text-[#172B24]">
              Switch to {portalLabel}?
            </h1>
            <p className="text-sm text-[#64746C] leading-relaxed">
              You are currently signed in as <strong>{user.role}</strong> ({user.email}). To continue to{' '}
              {portalLabel}, sign out of your current account first.
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end border-t border-[#DDE7E1] pt-4">
          <button
            type="button"
            disabled={switching}
            onClick={() => navigate('/', { replace: true })}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Cancel
          </button>
          <button
            type="button"
            disabled={switching}
            onClick={handleConfirmSwitch}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
          >
            {switching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            {switching ? 'Signing out...' : 'Sign Out & Continue'}
          </button>
        </div>
      </div>
    </div>
  );
}
