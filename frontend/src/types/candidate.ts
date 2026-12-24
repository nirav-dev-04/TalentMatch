export type ExperienceLevel = 'Fresher' | 'Junior' | 'MidLevel' | 'Senior';
export type JobType = 'FullTime' | 'PartTime' | 'Internship' | 'Contract';
export type WorkMode = 'OnSite' | 'Hybrid' | 'Remote';
export type ResumeParsingStatus = 'Pending' | 'Processing' | 'Completed' | 'Failed';

export interface ProfileCompletion {
  percentage: number;
  completedSections: string[];
  missingSections: string[];
}

export interface Skill {
  id: string;
  name: string;
  normalizedName: string;
  category: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string;
  endDate?: string | null;
  isCurrentlyStudying: boolean;
  grade?: string | null;
  description?: string | null;
}

export interface Experience {
  id: string;
  companyName: string;
  jobTitle: string;
  employmentType: JobType;
  location?: string | null;
  startDate: string;
  endDate?: string | null;
  isCurrentlyWorking: boolean;
  description?: string | null;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  technologies?: string | null;
  gitHubUrl?: string | null;
  liveUrl?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export interface Certification {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate?: string | null;
  expiryDate?: string | null;
  credentialId?: string | null;
  credentialUrl?: string | null;
}

export interface Resume {
  id: string;
  originalFileName: string;
  contentType: string;
  fileSize: number;
  isActive: boolean;
  parsingStatus: ResumeParsingStatus;
  uploadedAt: string;
}

export interface CandidateProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  professionalHeadline?: string | null;
  professionalSummary?: string | null;
  location?: string | null;
  linkedInUrl?: string | null;
  gitHubUrl?: string | null;
  portfolioUrl?: string | null;
  preferredJobType?: JobType | null;
  preferredWorkMode?: WorkMode | null;
  preferredLocation?: string | null;
  experienceLevel?: ExperienceLevel | null;
  createdAt: string;
  updatedAt?: string | null;
  completion: ProfileCompletion;
  skills: Skill[];
  educations: Education[];
  experiences: Experience[];
  projects: Project[];
  certifications: Certification[];
  resumes: Resume[];
}

export interface UpdateCandidateProfilePayload {
  phoneNumber?: string;
  professionalHeadline?: string;
  professionalSummary?: string;
  location?: string;
  linkedInUrl?: string;
  gitHubUrl?: string;
  portfolioUrl?: string;
  preferredJobType?: JobType | '';
  preferredWorkMode?: WorkMode | '';
  preferredLocation?: string;
  experienceLevel?: ExperienceLevel | '';
}
