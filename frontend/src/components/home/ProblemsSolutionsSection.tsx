import { ResumeExtractionAnimation } from './animations/ResumeExtractionAnimation';
import { CandidateMatchingAnimation } from './animations/CandidateMatchingAnimation';
import { HiringPipelineAnimation } from './animations/HiringPipelineAnimation';

export function ProblemsSolutionsSection() {
  return (
    <section className="border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
            Why TalentMatch
          </p>
          <h2 className="font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
            Hiring shouldn&apos;t be this complicated.
          </h2>
          <p className="text-base leading-relaxed text-[#64746C]">
            Traditional recruitment leaves candidates guessing and hiring teams buried in manual
            sorting. TalentMatch replaces guesswork with structured, transparent workflows.
          </p>
        </div>

        <div className="space-y-6">
          <ResumeExtractionAnimation />
          <CandidateMatchingAnimation />
          <HiringPipelineAnimation />
        </div>
      </div>
    </section>
  );
}
