import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';

const faqs = [
  {
    q: 'What is TalentMatch?',
    a: 'TalentMatch is a recruitment marketplace and applicant tracking platform that connects job seekers with verified companies through structured profiles, explainable skill matching, and end-to-end interview and offer workflows.',
  },
  {
    q: 'Who can use TalentMatch?',
    a: 'Job seekers can register as Candidates to discover jobs, manage resumes, and track applications. Employers can register as Recruiters to set up their company profile, publish openings, and manage hiring pipelines.',
  },
  {
    q: 'How does resume analysis work?',
    a: 'When you upload a text-readable PDF resume, TalentMatch extracts candidate skills, education, work experience, and project details into a draft summary. You always review and approve those fields before they update your profile.',
  },
  {
    q: 'How are compatibility scores calculated?',
    a: 'Compatibility scores combine four weighted criteria: Required Skills (60%), Relevant Experience (15%), Project & Work Evidence (15%), and Preferred Skills (10%). Missing items are shown transparently as unconfirmed rather than hidden.',
  },
  {
    q: 'Can candidates withdraw and reapply?',
    a: 'Yes. If you withdraw an active application while a job opening is still published and accepting applications, you can reapply cleanly while preserving your previous application status timeline.',
  },
  {
    q: 'How do companies become verified?',
    a: 'Recruiters submit their company profile during onboarding. New companies start with Pending verification status and are reviewed by a platform administrator before their published job postings become visible to candidates.',
  },
  {
    q: 'Does AI make hiring decisions?',
    a: 'No. TalentMatch never automatically shortlists, rejects, or hires candidates. Match scores and resume extractions are advisory tools designed to support human review and transparent decision-making.',
  },
  {
    q: 'Which resume formats are supported?',
    a: 'TalentMatch currently supports text-readable PDF resumes up to 5 MB. Image-only scanned PDFs or non-PDF files cannot be parsed automatically, though candidates can always enter or edit profile details manually.',
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="faq" className="scroll-mt-20 border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            Frequently Asked Questions
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Clear answers about how TalentMatch works
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-heading text-sm font-bold text-[#172720] hover:bg-[#F7F7F2] sm:text-base cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#075E46] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-[#DDE7E1] px-5 py-4 text-sm leading-relaxed text-[#64746C]">
                        {faq.a}
                      </p>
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
