import { CheckCircle2, HelpCircle, Scale } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const components = [
  { label: 'Required Skills Coverage (60%)', score: 90 },
  { label: 'Relevant Experience (15%)', score: 80 },
  { label: 'Project & Work Evidence (15%)', score: 85 },
  { label: 'Preferred Skills Coverage (10%)', score: 65 },
];

export function MatchingEngineSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="ai-matching" className="scroll-mt-20 bg-white py-16 sm:py-24 border-y border-[#DDE7E1]">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Explanatory Content */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="space-y-5 lg:col-span-6"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Explainable Matching Engine
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Transparent compatibility scoring under human control
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            TalentMatch pairs AI-extracted resume evidence with a deterministic, versioned C#
            matching engine. Every score breaks down into concrete criteria—never an opaque black
            box.
          </p>

          <ul className="space-y-3 text-sm text-[#172B24]">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8A62]" />
              <span>
                Compares required skills, preferred skills, experience, and project evidence.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#075E46]" />
              <span>
                Missing candidate evidence is marked as unconfirmed rather than assumed failure.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Scale className="mt-0.5 h-4 w-4 shrink-0 text-[#075E46]" />
              <span>
                Advisory only: TalentMatch never automatically shortlists, rejects, or hires
                candidates.
              </span>
            </li>
          </ul>
        </motion.div>

        {/* Right: Animated Compatibility Visualization */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6"
        >
          <div className="rounded-3xl border border-[#DDE7E1] bg-[#F5F8F6] p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#64746C]">
                  Match Breakdown · Illustrative Preview
                </p>
                <h3 className="mt-1 font-heading text-lg font-bold text-[#172B24]">
                  Junior ASP.NET Core Developer
                </h3>
              </div>
              <div className="rounded-2xl bg-[#075E46] px-4 py-2 text-center text-white">
                <span className="font-heading text-2xl font-extrabold">84%</span>
                <span className="block text-[10px] uppercase tracking-wider text-[#E8F4EE]">
                  Relevance
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {components.map((comp) => (
                <div key={comp.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-[#172B24]">
                    <span>{comp.label}</span>
                    <span className="font-semibold text-[#075E46]">{comp.score}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white border border-[#DDE7E1]">
                    <motion.div
                      initial={prefersReducedMotion ? { width: `${comp.score}%` } : { width: '0%' }}
                      whileInView={{ width: `${comp.score}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="h-full rounded-full bg-[#0D8A62]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#DDE7E1] bg-white p-3.5">
                <p className="text-xs font-semibold text-[#075E46]">Matched Skills</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['C#', 'ASP.NET Core', 'PostgreSQL', 'REST API'].map((s) => (
                    <span
                      key={s}
                      className="rounded-md bg-[#E8F4EE] px-2 py-0.5 text-[11px] font-medium text-[#075E46]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-[#DDE7E1] bg-white p-3.5">
                <p className="text-xs font-semibold text-[#64746C]">Unconfirmed Skills</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {['Redis', 'Docker'].map((s) => (
                    <span
                      key={s}
                      className="rounded-md border border-[#DDE7E1] bg-[#F5F8F6] px-2 py-0.5 text-[11px] font-medium text-[#64746C]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
