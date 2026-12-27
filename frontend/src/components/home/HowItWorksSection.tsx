import { RecruitmentJourney } from './animations/RecruitmentJourney';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-[#DDE7E1] bg-[#F7F7F2] py-16 sm:py-24">
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
              End-to-End Journey
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-[#172720] sm:text-4xl">
              How TalentMatch works
            </h2>
            <p className="mt-3 text-base text-[#64746C]">
              A transparent six-stage recruitment lifecycle connecting candidates and hiring teams.
            </p>
          </div>
          <p className="text-xs text-[#64746C]">
            Progression through interviews and offers depends on recruiter review at each stage.
          </p>
        </div>

        <RecruitmentJourney />
      </div>
    </section>
  );
}
