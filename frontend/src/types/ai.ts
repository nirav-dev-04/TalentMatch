import type { ExperienceLevel, JobType, ResumeParsingStatus, WorkMode } from './candidate';

export type AiProcessingJobStatus = 'Pending' | 'Processing' | 'Completed' | 'Failed';
export type EvidenceCompleteness = 'Sufficient' | 'Partial' | 'Insufficient';

export interface ParsedEducationItem {
  degree: string;
  institution: string;
  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface ParsedExperienceItem {
  companyName: string;
  jobTitle: string;
  employmentType?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
}

export interface ParsedProjectItem {
  title: string;
  technologies: string[];
  description?: string | null;
}

export interface ParsedCertificationItem {
  name: string;
  issuingOrganization?: string | null;
}

export interface ParsedResumeData {
  professionalSummary?: string | null;
  skills: string[];
  education: ParsedEducationItem[];
  experiences: ParsedExperienceItem[];
  projects: ParsedProjectItem[];
  certifications: ParsedCertificationItem[];
}

export interface ResumeProcessingStatus {
  resumeId: string;
  parsingStatus: ResumeParsingStatus;
  queueStatus?: AiProcessingJobStatus | null;
  attemptCount: number;
  safeErrorCode?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface ResumeParseResult {
  id: string;
  resumeId: string;
  processingStatus: ResumeParsingStatus;
  providerName: string;
  modelName: string;
  extractedData: ParsedResumeData;
  createdAt: string;
  reviewedAt?: string | null;
  approvedAt?: string | null;
}

export interface GeneratedJobDescription {
  description: string;
  responsibilities: string;
  qualifications: string;
  suggestedSkills: string[];
  providerName: string;
  modelName: string;
}

export interface ExtractedJobRequirements {
  requiredSkills: string[];
  preferredSkills: string[];
  minimumExperienceYears?: number | null;
  responsibilities: string;
  qualifications: string;
  providerName: string;
  modelName: string;
}

export interface ComponentScore {
  criterion: string;
  weightPercent: number;
  scorePercent?: number | null;
  status: string;
  detail: string;
}

export interface MatchResult {
  id: string;
  applicationId: string;
  jobId: string;
  resumeId: string;
  candidateName: string;
  jobTitle: string;
  score?: number | null;
  evidenceCompleteness: EvidenceCompleteness;
  componentScores: ComponentScore[];
  matchedRequiredSkills: string[];
  unconfirmedRequiredSkills: string[];
  matchedPreferredSkills: string[];
  evidenceItems: string[];
  explanation: string;
  algorithmVersion: string;
  jobRequirementsVersion: number;
  currentJobRequirementsVersion: number;
  isStale: boolean;
  createdAt: string;
}

export interface JobMatchingOverview {
  jobId: string;
  jobTitle: string;
  currentJobRequirementsVersion: number;
  bulkJobStatus?: AiProcessingJobStatus | null;
  results: MatchResult[];
}

export interface JobRecommendation {
  jobId: string;
  title: string;
  companyId: string;
  companyName: string;
  location: string;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  relevanceScore?: number | null;
  evidenceCompleteness: EvidenceCompleteness;
  matchingSkills: string[];
  unconfirmedSkills: string[];
  reason: string;
  publishedAt?: string | null;
}
