import { useState } from 'react';
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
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
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/', hash: 'features' },
  { label: 'For Candidates', to: '/', hash: 'candidates' },
  { label: 'For Recruiters', to: '/', hash: 'recruiters' },
  { label: 'Find Jobs', to: '/jobs' },
];

export function PublicHeader() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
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
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderAuthActions = (isMobile = false) => {
    if (isInitializing) {
      return (
        <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2 text-xs font-medium text-[#64746C]">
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
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62]"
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
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62]"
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

      // Authenticated Administrator on the public homepage:
      // Do NOT render a generic "Go to Dashboard" button that bypasses portal selection.
      return (
        <div className="relative">
          <button
            type="button"
            onClick={() => setAdminMenuOpen((v) => !v)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:border-[#075E46] cursor-pointer"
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
                  <p className="truncate text-xs font-semibold text-[#172B24]">{user.fullName}</p>
                  <p className="truncate text-[11px] text-[#64746C]">Administrator session active</p>
                </div>
                <Link
                  to="/candidate/login"
                  onClick={() => {
                    setAdminMenuOpen(false);
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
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
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#172B24] hover:bg-[#E8F4EE] hover:text-[#075E46]"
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

    return (
      <div className={`flex ${isMobile ? 'flex-col' : 'items-center'} gap-2.5`}>
        <Link
          to="/candidate/login"
          onClick={() => setMobileOpen(false)}
          className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-center text-sm font-medium text-[#172B24] transition-colors hover:bg-[#F5F8F6]"
        >
          Sign In
        </Link>
        <Link
          to="/candidate/register"
          onClick={() => setMobileOpen(false)}
          className="rounded-xl bg-[#075E46] px-4 py-2 text-center text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
        >
          Get Started
        </Link>
      </div>
    );
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-all duration-200 ${
        scrolled
          ? 'border-[#DDE7E1] bg-white/95 shadow-sm backdrop-blur-md'
          : 'border-[#DDE7E1]/80 bg-white/90 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="TalentMatch Home"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded-lg"
        >
          <TalentMatchLogo variant="light" />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) =>
            item.hash ? (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="group relative whitespace-nowrap py-1 text-sm font-medium text-[#64746C] transition-colors hover:text-[#172B24] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded"
              >
                <span>{item.label}</span>
                <span className="absolute bottom-0 left-0 h-0.5 w-0 bg-[#075E46] transition-all duration-200 group-hover:w-full" />
              </button>
            ) : (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `group relative whitespace-nowrap py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded ${
                    isActive ? 'text-[#075E46]' : 'text-[#64746C] hover:text-[#172B24]'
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

        {/* Desktop Actions */}
        <div className="hidden lg:flex items-center">{renderAuthActions(false)}</div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-[#DDE7E1] p-2 text-[#172B24] hover:bg-[#F5F8F6] lg:hidden"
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
            className="overflow-hidden border-t border-[#DDE7E1] bg-white md:hidden"
          >
            <nav aria-label="Mobile" className="space-y-1 px-4 py-4">
              {navItems.map((item) =>
                item.hash ? (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#172B24] hover:bg-[#E8F4EE]"
                  >
                    {item.label}
                  </button>
                ) : (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#E8F4EE] text-[#075E46]' : 'text-[#172B24] hover:bg-[#F5F8F6]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )
              )}

              <div className="mt-4 border-t border-[#DDE7E1] pt-4">{renderAuthActions(true)}</div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
