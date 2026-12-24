import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { apiClient } from '../../services/api';
import type { User, UserRole } from '../../types/auth';

export function RoleDashboardPlaceholder({ portalRole }: { portalRole: UserRole }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const meQuery = useQuery<User>({
    queryKey: ['auth-me'],
    queryFn: async () => (await apiClient.get<User>('/api/auth/me')).data,
  });

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827]">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-semibold text-base">TalentMatch</span>
          <span className="ml-2 px-2.5 py-0.5 text-xs font-medium rounded-full bg-[#4F46E5]/10 text-[#4F46E5]">
            {portalRole} Portal
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-600">{user?.fullName}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6 sm:p-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#10B981]">
            <ShieldCheck className="w-5 h-5" />
            <h1 className="text-lg font-semibold text-[#111827]">
              {portalRole} Dashboard (Phase 2 Placeholder)
            </h1>
          </div>
          <p className="text-sm text-slate-600">
            Authentication and role-based route protection are active. Full {portalRole.toLowerCase()} modules will be implemented in the upcoming phases.
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm space-y-1.5">
            <div className="flex items-center gap-2 font-medium text-[#111827]">
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
              Verified Session (/api/auth/me)
            </div>
            {meQuery.data ? (
              <div className="text-slate-600 space-y-0.5 pl-6">
                <p>Name: {meQuery.data.fullName}</p>
                <p>Email: {meQuery.data.email}</p>
                <p>Role: {meQuery.data.role}</p>
              </div>
            ) : (
              <p className="text-slate-500 pl-6">Loading session details...</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
