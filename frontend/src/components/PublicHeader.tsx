import { useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { isValidUserRole, useAuth } from '../features/auth/AuthContext';
import { TalentMatchLogo } from './TalentMatchLogo';

interface NavItem {
  label: string;
  to: string;
  hash?: string;
}

const navItems: NavItem[] = [
  { label: 'Find Jobs', to: '/jobs' },
  { label: 'How It Works', to: '/', hash: 'how-it-works' },
  { label: 'Features', to: '/', hash: 'features' },
  { label: 'For Candidates', to: '/', hash: 'candidates' },
];

export function PublicHeader() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [employerMenuOpen, setEmployerMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const location = useLocation();
  const navigate = useNavigate();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 12);
  });

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    if (!item.hash) return;

    if (location.pathname === '/') {
      const el = document.getElementById(item.hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    navigate(`/#${item.hash}`);
  };

  const handleSignOut = async () => {
    setAdminMenuOpen(false);
    setEmployerMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderAuthActions = (isMobile = false) => {
    if (isInitializing) {
      return (
        <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] px-4 py-2 text-xs font-medium text-[#64746C]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#075E46]" />
          Checking session...
        </span>
      );
    }

    if (isAuthenticated && user && isValidUserRole(user.role)) {
      if (user.role === 'Candidate') {
        return (
          <div className={`flex ${isMobile ? 'flex-col' : 'items-center'} gap-2.5`}>
            <Link
              to="/candidate/dashboard"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#16866A]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Candidate Dashboard
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-sm font-medium text-[#64746C] hover:text-[#DC2626] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        );
      }

      if (user.role === 'Recruiter') {
        return (
          <div className={`flex ${isMobile ? 'flex-col' : 'items-center'} gap-2.5`}>
            <Link
              to="/recruiter/dashboard"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#16866A]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Recruiter Dashboard
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-sm font-medium text-[#64746C] hover:text-[#DC2626] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        );
      }

      // Authenticated Administrator on the public homepage (no Admin login link exposed publicly)
      return (
        <div className="relative">
          <button
            type="button"
            onClick={() => setAdminMenuOpen((v) => !v)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] px-3.5 py-2 text-xs font-semibold text-[#172720] hover:border-[#075E46] cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4 text-[#075E46]" />
            <span>Admin Session</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#64746C]" />
          </button>

          {adminMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setAdminMenuOpen(false)} />
              <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-lg">
                <div className="border-b border-[#DDE7E1] px-3 py-2 mb-1">
                  <p className="truncate text-xs font-semibold text-[#172720]">{user.fullName}</p>
                  <p className="truncate text-[11px] text-[#64746C]">Administrator session active</p>
                </div>
                <Link
                  to="/candidate/login"
                  onClick={() => {
                    setAdminMenuOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46]"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Switch to Candidate Portal
                </Link>
                <Link
                  to="/recruiter/login"
                  onClick={() => {
                    setAdminMenuOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46]"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Switch to Recruiter Portal
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    if (isMobile) {
      return (
        <div className="flex flex-col gap-2.5">
          <Link
            to="/candidate/login"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-center text-sm font-semibold text-[#172720] transition-colors hover:bg-[#F7F7F2]"
          >
            Candidate Sign In
          </Link>
          <div className="rounded-xl border border-[#DDE7E1] bg-[#F7F7F2] p-2 space-y-1.5">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
              For Employers
            </p>
            <Link
              to="/recruiter/login"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-2.5 py-2 text-sm font-medium text-[#172720] hover:bg-white"
            >
              Recruiter Sign In
            </Link>
            <Link
              to="/recruiter/register"
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg bg-[#075E46] px-2.5 py-2 text-center text-sm font-semibold text-white hover:bg-[#16866A]"
            >
              Create Recruiter Account
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2.5">
        <Link
          to="/candidate/login"
          className="whitespace-nowrap rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-sm font-semibold text-[#172720] transition-colors hover:border-[#075E46] hover:bg-[#F7F7F2]"
        >
          Candidate Sign In
        </Link>

        {/* For Employers Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setEmployerMenuOpen((v) => !v)}
            aria-expanded={employerMenuOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#16866A] cursor-pointer"
          >
            <span>For Employers</span>
            <ChevronDown className={`h-4 w-4 transition-transform ${employerMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {employerMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setEmployerMenuOpen(false)} />
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-[#DDE7E1] bg-white p-1.5 shadow-lg"
              >
                <div className="border-b border-[#DDE7E1] px-3 py-2 mb-1">
                  <p className="text-xs font-semibold text-[#172720]">Hiring &amp; Recruitment</p>
                  <p className="text-[11px] text-[#64746C]">Manage jobs, matching &amp; interviews</p>
                </div>
                <Link
                  to="/recruiter/login"
                  role="menuitem"
                  onClick={() => setEmployerMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46]"
                >
                  <Briefcase className="h-3.5 w-3.5 text-[#075E46]" />
                  Recruiter Sign In
                </Link>
                <Link
                  to="/recruiter/register"
                  role="menuitem"
                  onClick={() => setEmployerMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46]"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[#075E46]" />
                  Create Recruiter Account
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-200 ${
        scrolled
          ? 'border-[#DDE7E1] bg-white/95 shadow-sm backdrop-blur-md'
          : 'border-[#DDE7E1]/80 bg-[#F7F7F2]/95 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="TalentMatch Home"
          className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46]"
        >
          <TalentMatchLogo variant="light" />
        </Link>

        {/* Center Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) =>
            item.hash ? (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="group relative whitespace-nowrap py-1 text-sm font-medium text-[#64746C] transition-colors hover:text-[#172720] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded"
              >
                <span>{item.label}</span>
                <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-[#075E46] transition-all duration-200 group-hover:w-full" />
              </button>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                className={({ isActive }) =>
                  `group relative whitespace-nowrap py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded ${
                    isActive ? 'text-[#075E46] font-semibold' : 'text-[#64746C] hover:text-[#172720]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    <span
                      className={`absolute bottom-0 left-0 h-0.5 bg-[#075E46] transition-all duration-200 ${
                        isActive ? 'w-full' : 'w-0 group-hover:w-full'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            )
          )}
        </nav>

        {/* Right Desktop Actions */}
        <div className="hidden lg:flex items-center">{renderAuthActions(false)}</div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-[#DDE7E1] bg-white p-2 text-[#172720] hover:bg-[#E8F3ED] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[#DDE7E1] bg-white lg:hidden"
          >
            <div className="mx-auto max-w-[1360px] space-y-3 px-4 py-4">
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {navItems.map((item) =>
                  item.hash ? (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46] cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#172720] hover:bg-[#E8F3ED] hover:text-[#075E46]"
                    >
                      {item.label}
                    </Link>
                  )
                )}
              </nav>
              <div className="border-t border-[#DDE7E1] pt-3">{renderAuthActions(true)}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
