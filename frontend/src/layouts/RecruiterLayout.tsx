import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { NotificationBell } from '../components/NotificationBell';
import { PageTransition } from '../components/motion/PageTransition';
import { TalentMatchLogo } from '../components/TalentMatchLogo';
import { useAuth } from '../features/auth/AuthContext';
import { useSidebarPreference } from '../hooks/useSidebarPreference';
import { recruiterService } from '../services/recruiterService';

interface NavGroup {
  title: string;
  items: { label: string; to: string; icon: typeof LayoutDashboard }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/recruiter/dashboard', icon: LayoutDashboard },
      { label: 'Job Management', to: '/recruiter/jobs', icon: Briefcase },
      { label: 'Candidates', to: '/recruiter/applicants', icon: Users },
      { label: 'AI Matching', to: '/recruiter/ai-matching', icon: Sparkles },
      { label: 'Hiring Pipeline', to: '/recruiter/pipeline', icon: Kanban },
      { label: 'Interviews', to: '/recruiter/interviews', icon: Calendar },
    ],
  },
  {
    title: 'Insights',
    items: [{ label: 'Analytics', to: '/recruiter/analytics', icon: BarChart3 }],
  },
  {
    title: 'Organization',
    items: [
      { label: 'Company Profile', to: '/recruiter/company', icon: Building2 },
      { label: 'Settings', to: '/recruiter/settings', icon: Settings },
    ],
  },
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/recruiter/dashboard')) return 'Dashboard';
  if (pathname === '/recruiter/jobs/create') return 'Create Job';
  if (pathname.includes('/jobs/') && pathname.endsWith('/edit')) return 'Edit Job';
  if (pathname.includes('/jobs/') && pathname.endsWith('/applicants')) return 'Job Applicants';
  if (pathname.includes('/jobs/') && pathname.endsWith('/matching')) return 'AI Matching';
  if (pathname.startsWith('/recruiter/jobs/')) return 'Job Details';
  if (pathname.startsWith('/recruiter/jobs')) return 'Job Management';
  if (pathname.startsWith('/recruiter/applicants')) return 'Candidates';
  if (pathname.startsWith('/recruiter/applications/')) return 'Application Review';
  if (pathname.startsWith('/recruiter/ai-matching')) return 'AI Matching';
  if (pathname.startsWith('/recruiter/pipeline')) return 'Hiring Pipeline';
  if (pathname.startsWith('/recruiter/interviews')) return 'Interviews';
  if (pathname.startsWith('/recruiter/analytics')) return 'Analytics';
  if (pathname.startsWith('/recruiter/company')) return 'Company Profile';
  if (pathname.startsWith('/recruiter/settings')) return 'Account Settings';
  return 'Recruiter Portal';
}

export function RecruiterLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const [collapsed, toggleCollapsed] = useSidebarPreference('recruiter');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const { data: company } = useQuery({
    queryKey: ['recruiter-company'],
    queryFn: recruiterService.getMyCompany,
    retry: false,
  });

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.fullName || 'R')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  const pageTitle = getPageTitle(location.pathname);

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div
        className={`flex h-full flex-col border-r border-[#DDE7E1] bg-white transition-[width] duration-300 ease-out ${
          isCompact ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Top Brand (no toggle inside logo area) */}
        <div
          className={`flex h-16 items-center border-b border-[#DDE7E1] transition-all duration-300 ${
            isMobile
              ? 'justify-between px-5'
              : isCompact
                ? 'justify-center px-2'
                : 'justify-start px-5'
          }`}
        >
          <Link
            to="/recruiter/dashboard"
            className="flex items-center overflow-hidden rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46]"
            onClick={() => setMobileOpen(false)}
          >
            <TalentMatchLogo iconOnly={isCompact} />
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="cursor-pointer rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24] md:hidden"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Workspace Badge */}
        {!isCompact && (
          <div className="px-4 pt-4 pb-1">
            <div className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0D8A62]" />
                Recruiter Workspace
              </span>
              {company?.name && (
                <p className="mt-0.5 truncate text-xs font-medium text-[#172B24]">{company.name}</p>
              )}
            </div>
          </div>
        )}

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Recruiter navigation">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCompact && (
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isMatchingSubroute =
                  item.to === '/recruiter/ai-matching' && location.pathname.endsWith('/matching');
                const isJobsSubroute =
                  item.to === '/recruiter/jobs' &&
                  location.pathname.startsWith('/recruiter/jobs') &&
                  !location.pathname.endsWith('/matching');
                const isCandidatesSubroute =
                  item.to === '/recruiter/applicants' &&
                  (location.pathname.startsWith('/recruiter/applicants') ||
                    location.pathname.startsWith('/recruiter/applications/'));

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={isCompact ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) => {
                      const active =
                        isActive || isMatchingSubroute || isJobsSubroute || isCandidatesSubroute;
                      return `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isCompact ? 'justify-center' : ''
                      } ${
                        active
                          ? 'bg-[#E8F4EE] text-[#075E46] font-semibold'
                          : 'text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24]'
                      }`;
                    }}
                  >
                    {({ isActive }) => {
                      const active =
                        isActive || isMatchingSubroute || isJobsSubroute || isCandidatesSubroute;
                      return (
                        <>
                          {active && !isCompact && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#075E46]"
                            />
                          )}
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              active ? 'text-[#075E46]' : 'text-[#64746C] group-hover:text-[#172B24]'
                            }`}
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </>
                      );
                    }}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Profile + Sign Out */}
        <div className="border-t border-[#DDE7E1] p-3">
          <div
            className={`mb-2 flex items-center gap-3 rounded-xl bg-[#F5F8F6] p-2.5 ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <div
              title={isCompact ? user?.fullName || 'Recruiter' : undefined}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#075E46] font-heading text-xs font-bold text-white"
            >
              {initials}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#172B24]">{user?.fullName}</p>
                <p className="truncate text-xs text-[#64746C]">{company?.name || user?.email}</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? 'Sign out' : undefined}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#64746C] transition-colors hover:bg-red-50 hover:text-[#DC2626] ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F5F8F6] text-[#172B24]">
      {/* Desktop & Tablet Sticky Sidebar */}
      <aside className="sticky top-0 hidden h-screen shrink-0 md:block">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#102C24]/40 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={prefersReducedMotion ? false : { x: -270 }}
              animate={{ x: 0 }}
              exit={{ x: -270 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 h-full"
            >
              {renderSidebarContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#DDE7E1] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg p-2 text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DDE7E1] bg-white text-[#64746C] transition-colors hover:border-[#0D8A62] hover:bg-[#E8F4EE] hover:text-[#075E46] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] md:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4 transition-transform duration-200" />
              ) : (
                <PanelLeftClose className="h-4 w-4 transition-transform duration-200" />
              )}
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <Link
                to="/recruiter/dashboard"
                className="hidden sm:inline font-medium text-[#64746C] hover:text-[#075E46] transition-colors"
              >
                Recruiter
              </Link>
              <span className="hidden sm:inline text-[#DDE7E1]">/</span>
              <span className="truncate font-heading font-semibold text-[#172B24]">
                {pageTitle}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {company &&
              !location.pathname.startsWith('/recruiter/jobs') &&
              !location.pathname.startsWith('/recruiter/dashboard') &&
              !location.pathname.startsWith('/recruiter/settings') && (
                <Link
                  to="/recruiter/jobs/create"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D8A62]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Job
                </Link>
              )}

            <NotificationBell />

            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white py-1.5 pl-1.5 pr-2.5 text-sm transition-colors hover:border-[#0D8A62] cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F4EE] text-xs font-bold text-[#075E46] font-heading">
                  {initials}
                </span>
                <span className="hidden md:inline max-w-[130px] truncate font-medium text-[#172B24]">
                  {user?.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64746C]" />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setAccountMenuOpen(false)}
                    />
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      role="menu"
                      className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-lg"
                    >
                      <div className="border-b border-[#DDE7E1] px-3 py-2 mb-1">
                        <p className="truncate text-xs font-semibold text-[#172B24]">{user?.fullName}</p>
                        <p className="truncate text-[11px] text-[#64746C]">{user?.email}</p>
                      </div>
                      <Link
                        to="/recruiter/company"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
                      >
                        <Building2 className="h-3.5 w-3.5" />
                        Company Profile
                      </Link>
                      <Link
                        to="/recruiter/settings"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                        Account Settings
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 cursor-pointer mt-0.5"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
