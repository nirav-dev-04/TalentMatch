import { CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

const extractedSkills = ['C#', 'ASP.NET Core', 'PostgreSQL', 'Entity Framework Core', 'React', 'Docker'];

export function ResumeIntelligenceSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="resume-analysis" className="scroll-mt-20 py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Visual + Animated Product Preview */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="relative lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl border border-[#DDE7E1] bg-white shadow-sm">
            <img
              src="/images/interview-session.jpg"
              alt="Professionals discussing structured resume qualifications"
              loading="lazy"
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="mt-4 sm:mt-0 sm:ml-auto sm:-mt-14 sm:mr-4 relative z-10 max-w-md rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-md">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-[#075E46]">
                <FileCheck2 className="h-4 w-4" />
                Structured Extraction Preview
              </span>
              <span className="text-[10px] font-medium uppercase text-[#64746C]">Illustrative</span>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#64746C]">
                <span>PDF Text Extraction &amp; AI Parse</span>
                <span className="font-semibold text-[#0D8A62]">Completed</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8F4EE]">
                <motion.div
                  initial={prefersReducedMotion ? { width: '100%' } : { width: '0%' }}
                  whileInView={{ width: '100%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="h-full rounded-full bg-[#0D8A62]"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {extractedSkills.map((skill, idx) => (
                <motion.span
                  key={skill}
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.25, delay: idx * 0.05 }}
                  className="rounded-md bg-[#E8F4EE] px-2.5 py-1 text-xs font-medium text-[#075E46]"
                >
                  {skill}
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Right: Explanatory Content */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="space-y-5 lg:col-span-6"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            AI Resume Intelligence
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Turn PDF resumes into structured, candidate-approved profiles
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            TalentMatch extracts plain text from uploaded, text-readable PDF resumes using PdfPig,
            redacts personal contact identifiers before sending text to Groq, and returns validated
            JSON for candidate review.
          </p>

          <ul className="space-y-3 text-sm text-[#172B24]">
            {[
              'Extracts technical skills, education, work history, and project details.',
              'Candidates review, edit, and explicitly approve fields before updating their profile.',
              'SHA-256 content hashing reuses prior valid parses for unchanged files.',
              'Supports text-readable PDFs (scanned image-only PDFs without OCR are rejected clearly).',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8A62]" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-xs text-[#64746C]">
            <ShieldCheck className="h-4 w-4 text-[#075E46]" />
            <span>Explicit candidate consent is required before external AI parsing.</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
