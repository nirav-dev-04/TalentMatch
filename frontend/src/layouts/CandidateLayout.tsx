import {
  Bookmark,
  Briefcase,
  Calendar,
  ChevronDown,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  User as UserIcon,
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

interface NavGroup {
  title: string;
  items: { label: string; to: string; icon: typeof LayoutDashboard }[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Career',
    items: [
      { label: 'Dashboard', to: '/candidate/dashboard', icon: LayoutDashboard },
      { label: 'Find Jobs', to: '/candidate/jobs', icon: Search },
      { label: 'AI Matches', to: '/candidate/matches', icon: Sparkles },
      { label: 'Saved Jobs', to: '/candidate/saved-jobs', icon: Bookmark },
    ],
  },
  {
    title: 'Recruitment',
    items: [
      { label: 'Applications', to: '/candidate/applications', icon: Briefcase },
      { label: 'Interviews', to: '/candidate/interviews', icon: Calendar },
      { label: 'Offers', to: '/candidate/offers', icon: FileText },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'My Profile', to: '/candidate/profile', icon: UserIcon },
      { label: 'My Resume', to: '/candidate/resumes', icon: FileText },
      { label: 'Settings', to: '/candidate/settings', icon: Settings },
    ],
  },
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/candidate/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/candidate/jobs/')) return 'Job Details';
  if (pathname.startsWith('/candidate/jobs')) return 'Find Jobs';
  if (pathname.startsWith('/candidate/matches') || pathname.startsWith('/candidate/ai-matches')) return 'AI Matches';
  if (pathname.startsWith('/candidate/saved-jobs')) return 'Saved Jobs';
  if (pathname.startsWith('/candidate/applications/')) return 'Application Details';
  if (pathname.startsWith('/candidate/applications')) return 'My Applications';
  if (pathname.startsWith('/candidate/interviews')) return 'Interviews';
  if (pathname.startsWith('/candidate/offers')) return 'Offers';
  if (pathname.startsWith('/candidate/profile')) return 'My Profile';
  if (pathname.startsWith('/candidate/resumes')) return 'My Resume';
  if (pathname.startsWith('/candidate/settings')) return 'Settings';
  return 'Candidate Portal';
}

function getInitials(name?: string | null): string {
  if (!name) return 'C';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0]?.toUpperCase() ?? 'C';
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function CandidateLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const [collapsed, toggleCollapsed] = useSidebarPreference('candidate');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const pageTitle = getPageTitle(location.pathname);
  const initials = getInitials(user?.fullName);

  const renderNavContent = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex h-full flex-col border-r border-[#DDE7E1] bg-white">
        {/* Brand Header (no toggle inside logo area) */}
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
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46]"
          >
            <TalentMatchLogo variant="light" size="sm" iconOnly={isCompact} />
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24]"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {!isCompact && (
          <div className="px-4 pt-3 pb-1">
            <span className="inline-block rounded-md bg-[#E8F4EE] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#075E46]">
              Candidate Workspace
            </span>
          </div>
        )}

        {/* Navigation Groups */}
        <nav aria-label="Candidate navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isCompact && (
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={isCompact ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isCompact ? 'justify-center' : ''
                      } ${
                        isActive
                          ? 'bg-[#E8F4EE] text-[#075E46] font-semibold'
                          : 'text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && !isCompact && (
                          <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#075E46]" />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#075E46]' : 'text-[#64746C] group-hover:text-[#172B24]'
                          }`}
                        />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Profile & Sign Out */}
        <div className="space-y-2 border-t border-[#DDE7E1] p-3">
          <div
            className={`flex items-center gap-2.5 rounded-xl bg-[#F5F8F6] p-2 ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <div
              title={isCompact ? user?.fullName || 'Candidate' : undefined}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#075E46] text-xs font-bold text-white"
            >
              {initials}
            </div>
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#172B24]">{user?.fullName}</p>
                <p className="truncate text-[11px] text-[#64746C]">{user?.email}</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title={isCompact ? 'Sign Out' : undefined}
            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#64746C] transition-colors hover:bg-red-50 hover:text-[#DC2626] ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F5F8F6] text-[#172B24]">
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-300 ease-out md:block ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#102C24]/40"
            />
            <motion.div
              initial={prefersReducedMotion ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '-100%' }}
              transition={{ duration: 0.22 }}
              className="relative z-10 h-full w-64"
            >
              {renderNavContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#DDE7E1] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#DDE7E1] p-2 text-[#172B24] hover:bg-[#F5F8F6] md:hidden"
              aria-label="Open navigation"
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
            <div className="flex items-center gap-2 text-sm">
              <Link to="/candidate/dashboard" className="hidden text-[#64746C] hover:text-[#075E46] sm:inline">
                Candidate
              </Link>
              <span className="hidden text-[#DDE7E1] sm:inline">/</span>
              <span className="font-heading font-bold text-[#172B24]">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/candidate/jobs"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3 py-1.5 text-xs font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
            >
              <Search className="h-3.5 w-3.5" />
              Find Jobs
            </Link>
            <NotificationBell />

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-2.5 py-1.5 text-sm font-medium text-[#172B24] transition-colors hover:bg-[#F5F8F6] cursor-pointer"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#075E46] text-xs font-bold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-[140px] truncate sm:inline">{user?.fullName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#64746C]" />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white py-1.5 shadow-lg z-40"
                  >
                    <div className="border-b border-[#DDE7E1] px-4 py-2">
                      <p className="truncate text-xs font-semibold text-[#172B24]">{user?.fullName}</p>
                      <p className="truncate text-[11px] text-[#64746C]">{user?.email}</p>
                    </div>
                    <Link
                      to="/candidate/profile"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
                    >
                      My Profile
                    </Link>
                    <Link
                      to="/candidate/settings"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
                    >
                      Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="block w-full px-4 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <PageTransition routeKey={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
