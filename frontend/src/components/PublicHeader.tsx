import { useState } from 'react';
import { LayoutDashboard, Loader2, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getDashboardPathForRole, isValidUserRole, useAuth } from '../features/auth/AuthContext';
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
  const { user, isAuthenticated, isInitializing } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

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

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDE7E1] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="TalentMatch Home" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded-lg">
          <TalentMatchLogo variant="light" />
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) =>
            item.hash ? (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className="group relative py-1 text-sm font-medium text-[#64746C] transition-colors hover:text-[#172B24] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded"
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
                  `group relative py-1 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded ${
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
        <div className="hidden items-center gap-3 md:flex">
          {isInitializing ? (
            <span className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2 text-xs font-medium text-[#64746C]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#075E46]" />
              Checking session...
            </span>
          ) : isAuthenticated && user && isValidUserRole(user.role) ? (
            <Link
              to={getDashboardPathForRole(user.role)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
            >
              <LayoutDashboard className="h-4 w-4" />
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-sm font-medium text-[#172B24] transition-colors hover:bg-[#F5F8F6]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-[#075E46] px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-[#0D8A62] active:scale-[0.98]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-[#DDE7E1] p-2 text-[#172B24] hover:bg-[#F5F8F6] md:hidden"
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

              <div className="mt-4 flex flex-col gap-2 border-t border-[#DDE7E1] pt-4">
                {isInitializing ? (
                  <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-2.5 text-xs font-medium text-[#64746C]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#075E46]" />
                    Checking session...
                  </span>
                ) : isAuthenticated && user && isValidUserRole(user.role) ? (
                  <Link
                    to={getDashboardPathForRole(user.role)}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Go to Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-[#DDE7E1] px-4 py-2.5 text-center text-sm font-medium text-[#172B24]"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl bg-[#075E46] px-4 py-2.5 text-center text-sm font-semibold text-white"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
