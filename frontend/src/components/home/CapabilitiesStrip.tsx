import { CalendarCheck2, FileSearch, GitCompareArrows, Kanban } from 'lucide-react';

const capabilities = [
  {
    icon: FileSearch,
    title: 'AI Resume Parsing',
    desc: 'Extract skills, education, and project evidence from text-readable PDFs.',
  },
  {
    icon: GitCompareArrows,
    title: 'Intelligent Matching',
    desc: 'Explainable deterministic compatibility scores with matched and missing skills.',
  },
  {
    icon: Kanban,
    title: 'Applicant Tracking',
    desc: 'Structured hiring pipelines with append-only status history and notes.',
  },
  {
    icon: CalendarCheck2,
    title: 'Interview Management',
    desc: 'Multi-round scheduling, conflict checks, feedback, and offer tracking.',
  },
];

export function CapabilitiesStrip() {
  return (
    <section className="bg-[#102C24] py-10 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#D2AF70]">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-heading text-sm font-bold text-white">{cap.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{cap.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
