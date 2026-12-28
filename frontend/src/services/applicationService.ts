import { apiClient, createIdempotencyKey } from './api';
import type {
  ApplicationStatus,
  CandidateApplicationDetails,
  CandidateApplicationSummary,
  CandidateDashboardSummary,
  RecruiterApplicantSummary,
  RecruiterApplicationDetails,
  RecruiterNote,
  RecruiterPipeline,
} from '../types/applications';
import type { PagedResult } from '../types/companyAndJob';

export const applicationService = {
  apply: async (
    jobId: string,
    payload: { resumeId: string; coverLetter?: string },
    idempotencyKey?: string
  ): Promise<CandidateApplicationDetails> =>
    (
      await apiClient.post<CandidateApplicationDetails>(`/api/jobs/${jobId}/apply`, payload, {
        headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() },
      })
    ).data,

  getCandidateApplications: async (params: {
    search?: string;
    status?: ApplicationStatus | '';
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<CandidateApplicationSummary>> =>
    (
      await apiClient.get<PagedResult<CandidateApplicationSummary>>('/api/applications/me', {
        params: {
          search: params.search || undefined,
          status: params.status || undefined,
          sortBy: params.sortBy || 'latest',
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 10,
        },
      })
    ).data,

  getCandidateApplicationById: async (id: string): Promise<CandidateApplicationDetails> =>
    (await apiClient.get<CandidateApplicationDetails>(`/api/applications/${id}`)).data,

  withdraw: async (id: string): Promise<CandidateApplicationDetails> =>
    (await apiClient.patch<CandidateApplicationDetails>(`/api/applications/${id}/withdraw`)).data,

  reapply: async (
    id: string,
    payload?: { resumeId?: string; coverLetter?: string },
    idempotencyKey?: string
  ): Promise<CandidateApplicationDetails> =>
    (
      await apiClient.post<CandidateApplicationDetails>(
        `/api/applications/${id}/reapply`,
        payload ?? {},
        { headers: { 'Idempotency-Key': idempotencyKey ?? createIdempotencyKey() } }
      )
    ).data,

  getCandidateDashboardSummary: async (): Promise<CandidateDashboardSummary> =>
    (await apiClient.get<CandidateDashboardSummary>('/api/candidates/me/dashboard')).data,

  getRecruiterApplications: async (params: {
    jobId?: string;
    search?: string;
    status?: ApplicationStatus | '';
    skill?: string;
    sortBy?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<RecruiterApplicantSummary>> => {
    const url = params.jobId
      ? `/api/jobs/${params.jobId}/applicants`
      : '/api/recruiter/applications';
    return (
      await apiClient.get<PagedResult<RecruiterApplicantSummary>>(url, {
        params: {
          search: params.search || undefined,
          status: params.status || undefined,
          skill: params.skill || undefined,
          sortBy: params.sortBy || 'latest',
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 20,
        },
      })
    ).data;
  },

  getRecruiterApplicationById: async (id: string): Promise<RecruiterApplicationDetails> =>
    (await apiClient.get<RecruiterApplicationDetails>(`/api/recruiter/applications/${id}`)).data,

  updateStatus: async (
    id: string,
    payload: {
      newStatus: ApplicationStatus;
      publicMessage?: string;
      privateReason?: string;
      expectedConcurrencyStamp?: string;
    }
  ): Promise<RecruiterApplicationDetails> =>
    (await apiClient.patch<RecruiterApplicationDetails>(`/api/applications/${id}/status`, payload)).data,

  fetchSubmittedResumeBlob: async (id: string, mode: 'download' | 'preview'): Promise<Blob> => {
    const response = await apiClient.get<Blob>(`/api/applications/${id}/resume/${mode}`, {
      responseType: 'blob',
    });
    return response.data;
  },

  addNote: async (applicationId: string, content: string): Promise<RecruiterNote> =>
    (await apiClient.post<RecruiterNote>(`/api/applications/${applicationId}/notes`, { content })).data,

  updateNote: async (applicationId: string, noteId: string, content: string): Promise<RecruiterNote> =>
    (await apiClient.put<RecruiterNote>(`/api/applications/${applicationId}/notes/${noteId}`, { content })).data,

  deleteNote: async (applicationId: string, noteId: string): Promise<void> => {
    await apiClient.delete(`/api/applications/${applicationId}/notes/${noteId}`);
  },

  getPipeline: async (jobId?: string): Promise<RecruiterPipeline> =>
    (
      await apiClient.get<RecruiterPipeline>('/api/recruiter/pipeline', {
        params: { jobId: jobId || undefined },
      })
    ).data,
};
