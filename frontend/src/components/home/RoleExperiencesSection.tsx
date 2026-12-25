import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../../features/auth/AuthContext';

export function RoleExperiencesSection() {
  const { user, isAuthenticated } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Two Dedicated Portals
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Tailored workflows for candidates and recruiters
          </h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Candidate Panel */}
          <motion.div
            id="candidates"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.45 }}
            className="scroll-mt-20 overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white shadow-sm"
          >
            <div className="aspect-[16/9] overflow-hidden bg-[#E8F4EE]">
              <img
                src="/images/candidate-workspace.jpg"
                alt="Candidate reviewing job matches and applications on a laptop"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
            <div className="p-6 sm:p-8">
              <span className="inline-block rounded-full bg-[#E8F4EE] px-3 py-1 text-xs font-semibold text-[#075E46]">
                For Candidates
              </span>
              <h3 className="mt-3 font-heading text-2xl font-bold text-[#172B24]">
                Discover roles that match your real skills
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#64746C]">
                {[
                  'Find and filter verified jobs by skills, location, and work mode',
                  'Upload PDF resumes and review AI-extracted profile fields',
                  'View explainable job compatibility and unconfirmed skills',
                  'Track applications, withdraw, or reapply cleanly',
                  'Manage scheduled interviews and respond to job offers',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8A62]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62]"
                >
                  Explore Jobs
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {isAuthenticated && user?.role === 'Candidate' ? (
                  <Link
                    to={getDashboardPathForRole('Candidate')}
                    className="rounded-xl border border-[#DDE7E1] px-4 py-2.5 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                  >
                    Candidate Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/candidate/register"
                      className="rounded-xl border border-[#DDE7E1] px-4 py-2.5 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                    >
                      Candidate Sign Up
                    </Link>
                    <Link
                      to="/candidate/login"
                      className="rounded-xl border border-[#DDE7E1] px-4 py-2.5 text-sm font-medium text-[#64746C] hover:bg-[#F5F8F6] hover:text-[#172B24]"
                    >
                      Candidate Sign In
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>

          {/* Recruiter Panel */}
          <motion.div
            id="recruiters"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="scroll-mt-20 overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white shadow-sm"
          >
            <div className="aspect-[16/9] overflow-hidden bg-[#E8F4EE]">
              <img
                src="/images/recruiter-review.jpg"
                alt="Recruiter and hiring manager reviewing candidate applications"
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.02]"
              />
            </div>
            <div className="p-6 sm:p-8">
              <span className="inline-block rounded-full bg-[#102C24] px-3 py-1 text-xs font-semibold text-[#D2AF70]">
                For Recruiters
              </span>
              <h3 className="mt-3 font-heading text-2xl font-bold text-[#172B24]">
                Screen, interview, and hire with clarity
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#64746C]">
                {[
                  'Create and publish jobs after company verification',
                  'Generate editable job descriptions and extract skills with AI',
                  'Review applicants with deterministic match explanations',
                  'Move candidates across a validated Kanban hiring pipeline',
                  'Schedule interviews, record private feedback, and issue offers',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8A62]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                {isAuthenticated && user?.role === 'Recruiter' ? (
                  <Link
                    to={getDashboardPathForRole('Recruiter')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#102C24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#075E46]"
                  >
                    Recruiter Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/recruiter/register"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#102C24] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#075E46]"
                    >
                      Register as Recruiter
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/recruiter/login"
                      className="rounded-xl border border-[#DDE7E1] px-4 py-2.5 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6]"
                    >
                      Recruiter Sign In
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
