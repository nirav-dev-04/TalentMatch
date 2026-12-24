import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CapabilitiesStrip } from '../components/home/CapabilitiesStrip';
import { FaqSection } from '../components/home/FaqSection';
import { FeatureShowcaseBento } from '../components/home/FeatureShowcaseBento';
import { FinalCtaSection } from '../components/home/FinalCtaSection';
import { HeroSection } from '../components/home/HeroSection';
import { HowItWorksSection } from '../components/home/HowItWorksSection';
import { MatchingEngineSection } from '../components/home/MatchingEngineSection';
import { ProblemsSolutionsSection } from '../components/home/ProblemsSolutionsSection';
import { ResumeIntelligenceSection } from '../components/home/ResumeIntelligenceSection';
import { RoleExperiencesSection } from '../components/home/RoleExperiencesSection';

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
    <div className="overflow-x-clip">
      <HeroSection />
      <CapabilitiesStrip />
      <ProblemsSolutionsSection />
      <FeatureShowcaseBento />
      <ResumeIntelligenceSection />
      <MatchingEngineSection />
      <RoleExperiencesSection />
      <HowItWorksSection />
      <FaqSection />
      <FinalCtaSection />
    </div>
  );
}
