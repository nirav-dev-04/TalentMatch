import { apiClient } from './api';
import type { PagedResult } from '../types/companyAndJob';
import type {
  AdminAiJobDto,
  AdminAiOverviewDto,
  AdminAnalyticsDto,
  AdminCompanyDetailDto,
  AdminCompanySummaryDto,
  AdminDashboardDto,
  AdminJobDetailDto,
  AdminJobSummaryDto,
  AdminUserDetailDto,
  AdminUserSummaryDto,
  AnalyticsGroupBy,
  AuditLogDto,
  JobModerationStatus,
  JobPerformanceDto,
  JobReportDto,
  JobReportReason,
  JobReportStatus,
  RecruiterAnalyticsDto,
  RecruitmentFunnelDto,
  TimeSeriesPointDto,
} from '../types/phase8';

export const recruiterAnalyticsService = {
  async getOverview(params: { startDate?: string; endDate?: string; jobId?: string }) {
    const { data } = await apiClient.get<RecruiterAnalyticsDto>('/api/recruiter/analytics', { params });
    return data;
  },

  async getApplicationsOverTime(params: {
    startDate?: string;
    endDate?: string;
    jobId?: string;
    groupBy?: AnalyticsGroupBy;
  }) {
    const { data } = await apiClient.get<TimeSeriesPointDto[]>('/api/recruiter/analytics/applications-over-time', {
      params,
    });
    return data;
  },

  async getFunnel(params: { startDate?: string; endDate?: string; jobId?: string }) {
    const { data } = await apiClient.get<RecruitmentFunnelDto>('/api/recruiter/analytics/funnel', { params });
    return data;
  },

  async getJobPerformance(params: { startDate?: string; endDate?: string }) {
    const { data } = await apiClient.get<JobPerformanceDto[]>('/api/recruiter/analytics/job-performance', { params });
    return data;
  },
};

export const adminService = {
  async getDashboard() {
    const { data } = await apiClient.get<AdminDashboardDto>('/api/admin/dashboard');
    return data;
  },

  async getAnalytics(params: { startDate?: string; endDate?: string; groupBy?: AnalyticsGroupBy }) {
    const { data } = await apiClient.get<AdminAnalyticsDto>('/api/admin/analytics', { params });
    return data;
  },

  async getUsers(params: { search?: string; role?: string; isActive?: boolean; page?: number; pageSize?: number }) {
    const { data } = await apiClient.get<PagedResult<AdminUserSummaryDto>>('/api/admin/users', { params });
    return data;
  },

  async getUserById(id: string) {
    const { data } = await apiClient.get<AdminUserDetailDto>(`/api/admin/users/${id}`);
    return data;
  },

  async updateUserStatus(id: string, payload: { isActive: boolean; reason?: string }) {
    const { data } = await apiClient.patch<AdminUserDetailDto>(`/api/admin/users/${id}/status`, payload);
    return data;
  },

  async getCompanies(params: { search?: string; status?: string; page?: number; pageSize?: number }) {
    const { data } = await apiClient.get<PagedResult<AdminCompanySummaryDto>>('/api/admin/companies', { params });
    return data;
  },

  async getCompanyById(id: string) {
    const { data } = await apiClient.get<AdminCompanyDetailDto>(`/api/admin/companies/${id}`);
    return data;
  },

  async verifyCompany(
    id: string,
    payload: { verificationStatus: 'Pending' | 'Verified' | 'Rejected' | 'Suspended'; reason?: string }
  ) {
    const { data } = await apiClient.patch(`/api/admin/companies/${id}/verification`, payload);
    return data;
  },

  async getJobs(params: {
    search?: string;
    companyId?: string;
    status?: string;
    moderationStatus?: JobModerationStatus;
    page?: number;
    pageSize?: number;
  }) {
    const { data } = await apiClient.get<PagedResult<AdminJobSummaryDto>>('/api/admin/jobs', { params });
    return data;
  },

  async getJobById(id: string) {
    const { data } = await apiClient.get<AdminJobDetailDto>(`/api/admin/jobs/${id}`);
    return data;
  },

  async updateJobModeration(id: string, payload: { moderationStatus: JobModerationStatus; reason?: string }) {
    const { data } = await apiClient.patch<AdminJobDetailDto>(`/api/admin/jobs/${id}/moderation`, payload);
    return data;
  },

  async getReports(params: { status?: JobReportStatus; reason?: JobReportReason; page?: number; pageSize?: number }) {
    const { data } = await apiClient.get<PagedResult<JobReportDto>>('/api/admin/reports', { params });
    return data;
  },

  async getReportById(id: string) {
    const { data } = await apiClient.get<JobReportDto>(`/api/admin/reports/${id}`);
    return data;
  },

  async updateReportStatus(id: string, payload: { status: JobReportStatus; resolutionMessage?: string }) {
    const { data } = await apiClient.patch<JobReportDto>(`/api/admin/reports/${id}/status`, payload);
    return data;
  },

  async getAuditLogs(params: {
    action?: string;
    entityType?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    pageSize?: number;
  }) {
    const { data } = await apiClient.get<PagedResult<AuditLogDto>>('/api/admin/audit-logs', { params });
    return data;
  },

  async getAiOverview() {
    const { data } = await apiClient.get<AdminAiOverviewDto>('/api/admin/ai/overview');
    return data;
  },

  async getAiJobs(params: { status?: string; page?: number; pageSize?: number }) {
    const { data } = await apiClient.get<PagedResult<AdminAiJobDto>>('/api/admin/ai/jobs', { params });
    return data;
  },

  async retryAiJob(id: string) {
    const { data } = await apiClient.post<AdminAiJobDto>(`/api/admin/ai/jobs/${id}/retry`);
    return data;
  },

  async submitJobReport(jobId: string, payload: { reason: JobReportReason; description: string }) {
    const { data } = await apiClient.post(`/api/jobs/${jobId}/report`, payload);
    return data;
  },
};
