import { apiClient } from './api';
import type { PagedResult, PublicJob, PublicJobSuggestions, SavedJob } from '../types/companyAndJob';

export interface JobSearchParams {
  q?: string;
  company?: string;
  skills?: string;
  location?: string;
  jobType?: string;
  jobTypes?: string;
  workMode?: string;
  workModes?: string;
  experienceLevel?: string;
  experienceLevels?: string;
  postedWithinDays?: number;
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod?: string;
  sortBy?: string;
  page?: number;
  pageSize?: number;
}

export const jobService = {
  searchPublicJobs: async (params: JobSearchParams): Promise<PagedResult<PublicJob>> =>
    (
      await apiClient.get<PagedResult<PublicJob>>('/api/jobs', {
        params: {
          q: params.q || undefined,
          company: params.company || undefined,
          skills: params.skills || undefined,
          location: params.location || undefined,
          jobType: params.jobType || undefined,
          jobTypes: params.jobTypes || undefined,
          workMode: params.workMode || undefined,
          workModes: params.workModes || undefined,
          experienceLevel: params.experienceLevel || undefined,
          experienceLevels: params.experienceLevels || undefined,
          postedWithinDays: params.postedWithinDays || undefined,
          minSalary: params.minSalary || undefined,
          maxSalary: params.maxSalary || undefined,
          salaryPeriod: params.salaryPeriod || undefined,
          sortBy: params.sortBy || 'latest',
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 12,
        },
      })
    ).data,

  getPublicJobSuggestions: async (
    q: string,
    limit = 8,
    signal?: AbortSignal
  ): Promise<PublicJobSuggestions> =>
    (
      await apiClient.get<PublicJobSuggestions>('/api/jobs/suggestions', {
        params: { q: q || undefined, limit },
        signal,
      })
    ).data,

  getPublicJobById: async (id: string): Promise<PublicJob> =>
    (await apiClient.get<PublicJob>(`/api/jobs/${id}`)).data,

  getSavedJobs: async (): Promise<SavedJob[]> =>
    (await apiClient.get<SavedJob[]>('/api/candidates/me/saved-jobs')).data,

  saveJob: async (jobId: string): Promise<SavedJob> =>
    (await apiClient.post<SavedJob>(`/api/candidates/me/saved-jobs/${jobId}`)).data,

  removeSavedJob: async (jobId: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/saved-jobs/${jobId}`);
  },
};
