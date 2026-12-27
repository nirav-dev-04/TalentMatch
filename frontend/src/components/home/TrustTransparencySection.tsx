import {
  Building2,
  Eye,
  FileLock2,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

const trustPillars = [
  {
    icon: Building2,
    title: 'Verified company postings',
    desc: 'Companies must be verified before their published job openings appear in public candidate discovery.',
  },
  {
    icon: FileLock2,
    title: 'Private resume storage',
    desc: 'Uploaded PDF resumes are stored privately and served only to authorized candidates and hiring reviewers.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-based access',
    desc: 'Candidate, Recruiter, and Administrator workspaces are separated with strict policy-enforced permissions.',
  },
  {
    icon: Eye,
    title: 'Explainable matching criteria',
    desc: 'Compatibility scores show exact matched skills and unconfirmed requirements rather than hidden heuristics.',
  },
  {
    icon: UserCheck,
    title: 'Candidate review of extracted data',
    desc: 'Candidates inspect, edit, and approve resume-extracted skills and history before updating their profile.',
  },
  {
    icon: Scale,
    title: 'Recruiter-controlled decisions',
    desc: 'Automated insights are advisory only—human recruiters make every shortlisting, interview, and hiring decision.',
  },
];

export function TrustTransparencySection() {
  return (
    <section id="about" className="scroll-mt-20 border-b border-[#DDE7E1] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] space-y-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            Trust, Privacy &amp; Transparency
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Designed for accountable recruitment
          </h2>
          <p className="text-base text-[#64746C]">
            Clear boundaries around company verification, resume access, and human decision-making.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trustPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-6 space-y-2.5"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3ED] text-[#075E46]">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="font-heading text-base font-bold text-[#172720]">{pillar.title}</h3>
                <p className="text-sm leading-relaxed text-[#64746C]">{pillar.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
