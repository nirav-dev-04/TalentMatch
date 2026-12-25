import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, LayoutDashboard, LogIn, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TalentMatchLogo } from '../components/TalentMatchLogo';
import { getDashboardPathForRole, useAuth } from '../features/auth/AuthContext';

export function UnauthorizedPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const handleSwitchAccount = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F8F6] px-4 py-12 text-[#172B24]">
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-8 text-center shadow-sm space-y-6"
      >
        <div className="flex justify-center">
          <TalentMatchLogo variant="light" size="sm" />
        </div>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626] border border-red-200">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">Access Denied</h1>
          <p className="text-sm text-[#64746C] leading-relaxed">
            You do not have permission to view this workspace. Please return to your own portal or sign in with an authorized account.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {isAuthenticated && user ? (
            <Link
              to={getDashboardPathForRole(user.role)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Go to My Dashboard
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62]"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </Link>
          )}

          <div className="flex gap-2.5">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="flex-1 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2.5 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
              >
                Switch Account
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
