import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CandidateExperienceSection } from '../components/home/CandidateExperienceSection';
import { FaqSection } from '../components/home/FaqSection';
import { FeatureShowcaseBento } from '../components/home/FeatureShowcaseBento';
import { FinalCtaSection } from '../components/home/FinalCtaSection';
import { HeroSection } from '../components/home/HeroSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';
import { JobDiscoverySection } from '../components/home/JobDiscoverySection';
import { MatchingEngineSection } from '../components/home/MatchingEngineSection';
import { ProblemsSolutionsSection } from '../components/home/ProblemsSolutionsSection';
import { ProductWorkflowSection } from '../components/home/ProductWorkflowSection';
import { RecruiterExperienceSection } from '../components/home/RecruiterExperienceSection';
import { TrustTransparencySection } from '../components/home/TrustTransparencySection';

export function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [hash]);

  return (
    <div>
      <HeroSection />
      <JobDiscoverySection />
      <ProblemsSolutionsSection />
      <ProductWorkflowSection />
      <CandidateExperienceSection />
      <MatchingEngineSection />
      <FeatureShowcaseBento />
      <RecruiterExperienceSection />
      <HowItWorksSection />
      <TrustTransparencySection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
