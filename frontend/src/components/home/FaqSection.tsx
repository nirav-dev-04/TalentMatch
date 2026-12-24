import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const faqs = [
  {
    question: 'How does AI resume parsing work, and is my contact information protected?',
    answer:
      'When you consent to AI parsing, TalentMatch extracts plain text from your PDF resume, redacts email addresses and phone numbers before sending text to Groq, and saves the structured output as a draft for you to review and approve before updating your profile.',
  },
  {
    question: 'How are candidate-job compatibility scores calculated?',
    answer:
      'Scores are computed deterministically in C# using persisted resume/profile evidence and job requirements (60% required skills, 15% relevant experience, 15% project/work evidence, 10% preferred skills). Scores are advisory only and never automatically reject or hire candidates.',
  },
  {
    question: 'Can candidates track, withdraw, and reapply for jobs?',
    answer:
      'Yes. Candidates see an append-only status timeline on every application, can withdraw eligible applications, and can reapply while a job remains open—preserving all prior status history.',
  },
  {
    question: 'Are AI-generated job descriptions published automatically?',
    answer:
      'No. Recruiters can generate editable job description drafts and extract structured skills with AI, but must review, edit, and manually publish every listing.',
  },
  {
    question: 'Which resume file formats are supported?',
    answer:
      'TalentMatch supports text-readable PDF files up to 5 MB. Scanned or image-only PDFs without embedded text require OCR (not yet implemented) and return a clear error asking for a text-readable PDF.',
  },
  {
    question: 'Why must companies be verified before their jobs appear publicly?',
    answer:
      'Administrators verify newly registered companies before their published jobs appear in public search or accept applications, helping protect candidates from unverified or suspicious listings.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="faq" className="scroll-mt-20 py-16 sm:py-24">
      <div id="about" className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D8A62]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172B24] sm:text-4xl">
            Clear answers about how TalentMatch works
          </h2>
        </div>

        <div className="mt-10 divide-y divide-[#DDE7E1] rounded-2xl border border-[#DDE7E1] bg-white">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={faq.question} className="p-5 sm:p-6">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left font-heading text-base font-bold text-[#172B24] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#075E46] rounded"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#075E46] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 text-sm leading-relaxed text-[#64746C]">{faq.answer}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
