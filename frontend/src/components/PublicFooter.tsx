import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TalentMatchLogo } from './TalentMatchLogo';

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#102C24] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Top Portal Quick-Jump Bar */}
        <div className="mb-10 flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-heading text-sm font-bold text-white">
              Dedicated portals for every stage of hiring
            </p>
            <p className="text-xs text-slate-300">
              Jump directly to Candidate, Recruiter, or Public Job Discovery workflows.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
            >
              Browse Jobs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/candidate/login"
              className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              Candidate Portal
            </Link>
            <Link
              to="/recruiter/login"
              className="rounded-xl border border-white/20 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
            >
              Recruiter Portal
            </Link>
          </div>
        </div>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Column 1: Brand */}
          <div className="space-y-4 lg:col-span-1">
            <Link to="/" className="inline-block">
              <TalentMatchLogo variant="dark" />
            </Link>
            <p className="text-sm leading-relaxed text-slate-300">
              AI-assisted recruitment and applicant tracking platform connecting candidates with
              verified companies through explainable matching.
            </p>
            <p className="text-xs leading-relaxed text-slate-400">
              Privacy note: Uploaded PDF resumes are stored privately, and contact details are
              redacted before AI text extraction.
            </p>
          </div>

          {/* Column 2: Platform */}
          <div>
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-slate-300 transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/#features" className="text-slate-300 transition-colors hover:text-white">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/jobs" className="text-slate-300 transition-colors hover:text-white">
                  Find Jobs
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="text-slate-300 transition-colors hover:text-white">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Candidates */}
          <div>
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
              For Candidates
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/#resume-analysis" className="text-slate-300 transition-colors hover:text-white">
                  Resume Analysis
                </Link>
              </li>
              <li>
                <Link to="/#ai-matching" className="text-slate-300 transition-colors hover:text-white">
                  AI Matching
                </Link>
              </li>
              <li>
                <Link to="/candidate/register" className="text-slate-300 transition-colors hover:text-white">
                  Candidate Registration
                </Link>
              </li>
              <li>
                <Link to="/candidate/applications" className="text-slate-300 transition-colors hover:text-white">
                  Application Tracking
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Recruiters */}
          <div>
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
              For Recruiters
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/recruiter/register" className="text-slate-300 transition-colors hover:text-white">
                  Recruiter Registration
                </Link>
              </li>
              <li>
                <Link to="/recruiter/jobs" className="text-slate-300 transition-colors hover:text-white">
                  Job Management
                </Link>
              </li>
              <li>
                <Link to="/recruiter/pipeline" className="text-slate-300 transition-colors hover:text-white">
                  Applicant Tracking
                </Link>
              </li>
              <li>
                <Link to="/recruiter/interviews" className="text-slate-300 transition-colors hover:text-white">
                  Interview Management
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Resources */}
          <div>
            <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#D2AF70]">
              Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/#faq" className="text-slate-300 transition-colors hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/#about" className="text-slate-300 transition-colors hover:text-white">
                  About TalentMatch
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/nirav-dev-04/TalentMatch"
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-300 transition-colors hover:text-white"
                >
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {year} TalentMatch. Built for transparent, human-centered recruitment.</p>
          <p>Emerald Enterprise Design System</p>
        </div>
      </div>
    </footer>
  );
}
