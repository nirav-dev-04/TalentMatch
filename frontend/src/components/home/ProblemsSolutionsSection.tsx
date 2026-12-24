import { Filter, Layers, ScanSearch } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const items = [
  {
    icon: ScanSearch,
    problem: 'Manual Resume Screening',
    solution: 'Structured AI Extraction with Candidate Review',
    detail:
      'Instead of reading unformatted PDFs line by line, TalentMatch extracts skills, education, work history, and projects into structured drafts reviewed and approved by each candidate.',
  },
  {
    icon: Filter,
    problem: 'Irrelevant Applications',
    solution: 'Explainable Compatibility & Skill Transparency',
    detail:
      'Deterministic C# matching compares required skills, preferred skills, experience, and project evidence so candidates see fit upfront and recruiters focus on qualified applicants.',
  },
  {
    icon: Layers,
    problem: 'Fragmented Hiring Processes',
    solution: 'Unified ATS, Interviews, Offers & Analytics',
    detail:
      'Replace scattered spreadsheets and email threads with a single pipeline—tracking every application transition, interview round, feedback score, and offer decision.',
  },
];

export function ProblemsSolutionsSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Why TalentMatch
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Built to solve everyday hiring bottlenecks
          </h2>
          <p className="mt-3 text-base text-[#64746C]">
            Every capability in TalentMatch addresses a real friction point for candidates and
            recruitment teams.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.problem}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="flex flex-col justify-between rounded-2xl border border-[#DDE7E1] bg-white p-6 transition-colors hover:border-[#0D8A62]"
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-[#64746C]">
                    Challenge: {item.problem}
                  </p>
                  <h3 className="mt-1.5 font-heading text-lg font-bold text-[#172B24]">
                    {item.solution}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#64746C]">{item.detail}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
