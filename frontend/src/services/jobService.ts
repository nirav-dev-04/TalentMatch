import { apiClient } from './api';
import type { PagedResult, PublicJob, SavedJob } from '../types/companyAndJob';

export interface JobSearchParams {
  q?: string;
  company?: string;
  skills?: string;
  location?: string;
  jobType?: string;
  workMode?: string;
  experienceLevel?: string;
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
          workMode: params.workMode || undefined,
          experienceLevel: params.experienceLevel || undefined,
          sortBy: params.sortBy || 'latest',
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 12,
        },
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
