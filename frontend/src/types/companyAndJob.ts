import type { RecruiterApplicantSummary } from './applications';
import type { ExperienceLevel, JobType, WorkMode } from './candidate';

export type CompanyVerificationStatus = 'Pending' | 'Verified' | 'Rejected' | 'Suspended';
export type JobStatus = 'Draft' | 'Published' | 'Closed' | 'Archived';
export type SalaryPeriod = 'Monthly' | 'Annual';

export interface Company {
  id: string;
  name: string;
  description?: string | null;
  industry: string;
  website?: string | null;
  location: string;
  companySize?: string | null;
  contactEmail: string;
  verificationStatus: CompanyVerificationStatus;
  createdAt: string;
  updatedAt?: string | null;
}

export interface UpsertCompanyPayload {
  name: string;
  description?: string;
  industry: string;
  website?: string;
  location: string;
  companySize?: string;
  contactEmail: string;
}

export interface JobApplicantCount {
  jobId: string;
  jobTitle: string;
  status: JobStatus;
  applicantCount: number;
}

export interface RecruiterDashboard {
  hasCompany: boolean;
  companyVerificationStatus?: CompanyVerificationStatus | null;
  totalJobs: number;
  draftJobs: number;
  publishedJobs: number;
  closedJobs: number;
  archivedJobs: number;
  totalApplicants: number;
  newApplications: number;
  underReviewApplications: number;
  shortlistedApplications: number;
  rejectedApplications: number;
  recentApplications?: RecruiterApplicantSummary[];
  jobApplicantCounts?: JobApplicantCount[];
  upcomingInterviews?: number;
  completedInterviews?: number;
  offersIssued?: number;
  hiredCandidates?: number;
}

export interface JobSkill {
  skillId: string;
  name: string;
  normalizedName: string;
  category: string;
  isRequired: boolean;
}

export interface JobSkillInput {
  skillId?: string;
  skillName?: string;
  isRequired: boolean;
}

export interface RecruiterJob {
  id: string;
  companyId: string;
  companyName: string;
  title: string;
  department?: string | null;
  description: string;
  responsibilities?: string | null;
  qualifications?: string | null;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  minimumExperienceYears?: number | null;
  maximumExperienceYears?: number | null;
  location: string;
  minimumSalary?: number | null;
  maximumSalary?: number | null;
  salaryCurrency: string;
  salaryPeriod?: SalaryPeriod | null;
  numberOfVacancies: number;
  applicationDeadline?: string | null;
  status: JobStatus;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  skills: JobSkill[];
}

export interface PublicJob {
  id: string;
  companyId: string;
  companyName: string;
  companyIndustry: string;
  companyLocation: string;
  companyWebsite?: string | null;
  title: string;
  department?: string | null;
  description: string;
  responsibilities?: string | null;
  qualifications?: string | null;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  minimumExperienceYears?: number | null;
  maximumExperienceYears?: number | null;
  location: string;
  minimumSalary?: number | null;
  maximumSalary?: number | null;
  salaryCurrency: string;
  salaryPeriod?: SalaryPeriod | null;
  numberOfVacancies: number;
  applicationDeadline?: string | null;
  publishedAt?: string | null;
  skills: JobSkill[];
  isSaved: boolean;
  hasApplied?: boolean;
  existingApplicationId?: string | null;
  existingApplicationStatus?: string | null;
}

export interface UpsertJobPayload {
  title: string;
  department?: string;
  description: string;
  responsibilities?: string;
  qualifications?: string;
  jobType: JobType;
  workMode: WorkMode;
  experienceLevel: ExperienceLevel;
  minimumExperienceYears?: number | null;
  maximumExperienceYears?: number | null;
  location: string;
  minimumSalary?: number | null;
  maximumSalary?: number | null;
  salaryCurrency: string;
  salaryPeriod?: SalaryPeriod | null;
  numberOfVacancies: number;
  applicationDeadline?: string | null;
  skills: JobSkillInput[];
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PublicJobSuggestions {
  jobTitles: string[];
  skills: string[];
  companies: string[];
  locations: string[];
}

export interface SavedJob {
  jobId: string;
  savedAt: string;
  isAvailable: boolean;
  status: JobStatus;
  job: PublicJob;
}
