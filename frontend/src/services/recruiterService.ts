import { apiClient } from './api';
import type {
  Company,
  JobStatus,
  PagedResult,
  RecruiterDashboard,
  RecruiterJob,
  UpsertCompanyPayload,
  UpsertJobPayload,
} from '../types/companyAndJob';

export const recruiterService = {
  getDashboard: async (): Promise<RecruiterDashboard> =>
    (await apiClient.get<RecruiterDashboard>('/api/recruiter/dashboard')).data,

  getMyCompany: async (): Promise<Company> =>
    (await apiClient.get<Company>('/api/companies/me')).data,

  createCompany: async (payload: UpsertCompanyPayload): Promise<Company> =>
    (await apiClient.post<Company>('/api/companies', payload)).data,

  updateMyCompany: async (payload: UpsertCompanyPayload): Promise<Company> =>
    (await apiClient.put<Company>('/api/companies/me', payload)).data,

  getRecruiterJobs: async (params: {
    search?: string;
    status?: JobStatus | '';
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<RecruiterJob>> =>
    (
      await apiClient.get<PagedResult<RecruiterJob>>('/api/recruiter/jobs', {
        params: {
          search: params.search || undefined,
          status: params.status || undefined,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 20,
        },
      })
    ).data,

  getRecruiterJobById: async (id: string): Promise<RecruiterJob> =>
    (await apiClient.get<RecruiterJob>(`/api/recruiter/jobs/${id}`)).data,

  createDraftJob: async (payload: UpsertJobPayload): Promise<RecruiterJob> =>
    (await apiClient.post<RecruiterJob>('/api/jobs', payload)).data,

  updateJob: async (id: string, payload: UpsertJobPayload): Promise<RecruiterJob> =>
    (await apiClient.put<RecruiterJob>(`/api/jobs/${id}`, payload)).data,

  publishJob: async (id: string): Promise<RecruiterJob> =>
    (await apiClient.patch<RecruiterJob>(`/api/jobs/${id}/publish`)).data,

  closeJob: async (id: string): Promise<RecruiterJob> =>
    (await apiClient.patch<RecruiterJob>(`/api/jobs/${id}/close`)).data,

  archiveJob: async (id: string): Promise<RecruiterJob> =>
    (await apiClient.patch<RecruiterJob>(`/api/jobs/${id}/archive`)).data,
};
