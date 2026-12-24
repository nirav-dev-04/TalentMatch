import type {
  Certification,
  Education,
  Experience,
  ExperienceLevel,
  JobType,
  Project,
  Skill,
  WorkMode,
} from './candidate';

export type ApplicationStatus =
  | 'Applied'
  | 'UnderReview'
  | 'Shortlisted'
  | 'InterviewScheduled'
  | 'InterviewCompleted'
  | 'OfferIssued'
  | 'Hired'
  | 'Rejected'
  | 'Withdrawn';

export interface CandidateStatusHistory {
  id: string;
  previousStatus?: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  changedAt: string;
  publicMessage?: string | null;
}

export interface RecruiterStatusHistory {
  id: string;
  previousStatus?: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  changedByUserId: string;
  changedAt: string;
  publicMessage?: string | null;
  privateReason?: string | null;
}

export interface CandidateApplicationSummary {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  jobLocation: string;
  jobType: JobType;
  workMode: WorkMode;
  resumeId: string;
  resumeFileName: string;
  status: ApplicationStatus;
  appliedAt: string;
  withdrawnAt?: string | null;
  canReapply?: boolean;
}

export interface CandidateApplicationDetails extends CandidateApplicationSummary {
  coverLetter?: string | null;
  canWithdraw: boolean;
  updatedAt?: string | null;
  history: CandidateStatusHistory[];
}

export interface CandidateDashboardSummary {
  totalApplications: number;
  underReviewApplications: number;
  shortlistedApplications: number;
  rejectedApplications: number;
  recentApplications: CandidateApplicationSummary[];
  upcomingInterviews?: number;
  completedInterviews?: number;
  receivedOffers?: number;
}

export interface RecruiterNote {
  id: string;
  applicationId: string;
  recruiterProfileId: string;
  authorName: string;
  content: string;
  isOwnNote: boolean;
  createdAt: string;
  updatedAt?: string | null;
}

export interface RecruiterApplicantSummary {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateProfileId: string;
  candidateName: string;
  candidateEmail: string;
  candidateHeadline?: string | null;
  candidateLocation?: string | null;
  experienceLevel?: ExperienceLevel | null;
  skills: string[];
  status: ApplicationStatus;
  appliedAt: string;
  concurrencyStamp: string;
}

export interface RecruiterApplicationDetails {
  id: string;
  jobId: string;
  jobTitle: string;
  candidateProfileId: string;
  candidateName: string;
  candidateEmail: string;
  phoneNumber?: string | null;
  professionalHeadline?: string | null;
  professionalSummary?: string | null;
  location?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  portfolioUrl?: string | null;
  experienceLevel?: ExperienceLevel | null;
  resumeId: string;
  resumeFileName: string;
  resumeFileSize: number;
  coverLetter?: string | null;
  status: ApplicationStatus;
  concurrencyStamp: string;
  allowedNextStatuses: ApplicationStatus[];
  appliedAt: string;
  updatedAt?: string | null;
  withdrawnAt?: string | null;
  skills: Skill[];
  educations: Education[];
  experiences: Experience[];
  projects: Project[];
  certifications: Certification[];
  history: RecruiterStatusHistory[];
  notes: RecruiterNote[];
}

export interface PipelineStageGroup {
  status: ApplicationStatus;
  count: number;
  applications: RecruiterApplicantSummary[];
}

export interface RecruiterPipeline {
  selectedJobId?: string | null;
  totalApplications: number;
  stages: PipelineStageGroup[];
}
