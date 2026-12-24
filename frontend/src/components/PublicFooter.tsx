import { Link } from 'react-router-dom';
import { TalentMatchLogo } from './TalentMatchLogo';

export function PublicFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#102C24] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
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
                <Link to="/register" className="text-slate-300 transition-colors hover:text-white">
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
                <Link to="/register" className="text-slate-300 transition-colors hover:text-white">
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

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {year} TalentMatch. Built for transparent, human-centered recruitment.</p>
          <p>Emerald Enterprise Design System</p>
        </div>
      </div>
    </footer>
  );
}
