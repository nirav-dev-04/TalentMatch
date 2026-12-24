import { CalendarCheck2, Cpu, FileUp, GitCompareArrows, Send } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const steps = [
  {
    icon: FileUp,
    title: '1. Upload Resume',
    desc: 'Candidates upload a text-readable PDF resume stored privately.',
  },
  {
    icon: Cpu,
    title: '2. AI Analysis',
    desc: 'Groq parses skills, education, and projects for candidate approval.',
  },
  {
    icon: GitCompareArrows,
    title: '3. Discover Matches',
    desc: 'Deterministic C# matching highlights skill fit and gaps.',
  },
  {
    icon: Send,
    title: '4. Apply and Recruit',
    desc: 'Candidates apply and track status; recruiters screen in a Kanban ATS.',
  },
  {
    icon: CalendarCheck2,
    title: '5. Interviews and Hiring',
    desc: 'Teams schedule rounds, record feedback, issue offers, and confirm hires.',
  },
];

export function HowItWorksSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="scroll-mt-20 bg-white py-16 sm:py-24 border-y border-[#DDE7E1]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Workflow
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            How TalentMatch works
          </h2>
          <p className="mt-3 text-base text-[#64746C]">
            A transparent five-step lifecycle connecting talent and hiring teams.
          </p>
        </div>

        <div className="relative mt-12">
          {/* Desktop horizontal connecting line */}
          <div className="pointer-events-none absolute left-8 right-8 top-6 hidden h-0.5 bg-[#DDE7E1] lg:block" />

          <div className="grid gap-8 lg:grid-cols-5 lg:gap-6">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.title}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.4, delay: idx * 0.08 }}
                  className="relative flex gap-4 lg:flex-col lg:gap-3"
                >
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DDE7E1] bg-[#E8F4EE] text-[#075E46]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-bold text-[#172B24]">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#64746C]">{step.desc}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
