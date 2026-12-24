import { apiClient } from './api';
import type {
  ExtractedJobRequirements,
  GeneratedJobDescription,
  JobMatchingOverview,
  JobRecommendation,
  MatchResult,
  ParsedResumeData,
  ResumeParseResult,
  ResumeProcessingStatus,
} from '../types/ai';
import type { ExperienceLevel, WorkMode } from '../types/candidate';
import type { PagedResult } from '../types/companyAndJob';

export const aiService = {
  parseResume: async (resumeId: string, consentToExternalProcessing = true): Promise<ResumeProcessingStatus> =>
    (await apiClient.post<ResumeProcessingStatus>(`/api/resumes/${resumeId}/parse`, { consentToExternalProcessing })).data,

  getResumeStatus: async (resumeId: string): Promise<ResumeProcessingStatus> =>
    (await apiClient.get<ResumeProcessingStatus>(`/api/resumes/${resumeId}/status`)).data,

  getParseResult: async (resumeId: string): Promise<ResumeParseResult> =>
    (await apiClient.get<ResumeParseResult>(`/api/resumes/${resumeId}/parse-result`)).data,

  approveParsedData: async (
    resumeId: string,
    payload: {
      acceptSummary: boolean;
      acceptSkills: boolean;
      acceptEducation: boolean;
      acceptExperiences: boolean;
      acceptProjects: boolean;
      acceptCertifications: boolean;
      editedData: ParsedResumeData;
    }
  ): Promise<void> => {
    await apiClient.post(`/api/resumes/${resumeId}/approve-parsed-data`, payload);
  },

  generateJobDescription: async (payload: {
    jobTitle: string;
    department?: string;
    requiredSkills: string[];
    preferredSkills: string[];
    experienceLevel: ExperienceLevel;
    workMode: WorkMode;
    additionalRequirements?: string;
  }): Promise<GeneratedJobDescription> =>
    (await apiClient.post<GeneratedJobDescription>('/api/ai/generate-job-description', payload)).data,

  extractJobRequirements: async (
    jobId: string,
    descriptionOverride?: string
  ): Promise<ExtractedJobRequirements> =>
    (await apiClient.post<ExtractedJobRequirements>(`/api/jobs/${jobId}/extract-requirements`, { descriptionOverride })).data,

  matchApplication: async (applicationId: string): Promise<MatchResult> =>
    (await apiClient.post<MatchResult>(`/api/applications/${applicationId}/match`)).data,

  runBulkMatching: async (jobId: string): Promise<{ jobId: string; status: string }> =>
    (await apiClient.post<{ jobId: string; status: string }>(`/api/jobs/${jobId}/matching/run`)).data,

  getJobMatchingResults: async (jobId: string): Promise<JobMatchingOverview> =>
    (await apiClient.get<JobMatchingOverview>(`/api/jobs/${jobId}/matching/results`)).data,

  getApplicationMatchDetails: async (applicationId: string): Promise<MatchResult> =>
    (await apiClient.get<MatchResult>(`/api/applications/${applicationId}/match-details`)).data,

  getRecommendations: async (params: {
    location?: string;
    jobType?: string;
    workMode?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<JobRecommendation>> =>
    (
      await apiClient.get<PagedResult<JobRecommendation>>('/api/candidates/me/recommendations', {
        params: {
          location: params.location || undefined,
          jobType: params.jobType || undefined,
          workMode: params.workMode || undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 10,
        },
      })
    ).data,
};
