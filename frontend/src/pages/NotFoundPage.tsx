import { ArrowLeft, LayoutDashboard, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TalentMatchLogo } from '../components/TalentMatchLogo';
import { getDashboardPathForRole, useAuth } from '../features/auth/AuthContext';

export function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F8F6] px-4 py-12 text-[#172B24]">
      <div className="w-full max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-8 text-center shadow-sm space-y-6">
        <div className="flex justify-center">
          <TalentMatchLogo variant="light" size="sm" />
        </div>

        <div className="space-y-2">
          <span className="inline-block rounded-full bg-[#E8F4EE] px-3 py-1 text-xs font-bold text-[#075E46]">
            404 — Page Not Found
          </span>
          <h1 className="font-heading text-2xl font-extrabold text-[#172B24]">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-[#64746C]">
            The link may have expired or the page address may have been mistyped.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {isAuthenticated && user && (
            <Link
              to={getDashboardPathForRole(user.role)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62] transition-colors"
            >
              <LayoutDashboard className="h-4 w-4" />
              Go to My Dashboard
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
            <Link
              to="/jobs"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2.5 text-xs font-semibold text-[#075E46] hover:bg-[#E8F4EE]"
            >
              <Search className="h-3.5 w-3.5" />
              Browse Jobs
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
