export type AnalyticsGroupBy = 'Day' | 'Week' | 'Month';

export type JobModerationStatus = 'Normal' | 'UnderReview' | 'Restricted';

export type JobReportReason =
  | 'FakeJob'
  | 'MisleadingInformation'
  | 'SuspiciousCompany'
  | 'InappropriateContent'
  | 'Discrimination'
  | 'Other';

export type JobReportStatus = 'Pending' | 'UnderReview' | 'Resolved' | 'Dismissed';

export interface TimeSeriesPointDto {
  label: string;
  periodStartUtc: string;
  count: number;
}

export interface ScoreBucketDto {
  rangeLabel: string;
  count: number;
}

export interface RecruiterAnalyticsDto {
  totalJobs: number;
  activeJobs: number;
  draftJobs: number;
  closedJobs: number;
  totalApplicants: number;
  appliedCount: number;
  underReviewCount: number;
  shortlistedCount: number;
  interviewScheduledCount: number;
  interviewCompletedCount: number;
  offerIssuedCount: number;
  hiredCount: number;
  rejectedCount: number;
  withdrawnCount: number;
  scheduledInterviewsCount: number;
  completedInterviewsCount: number;
  offersIssuedCount: number;
  acceptedOffersCount: number;
  interviewCompletionRatePercent: number | null;
  interviewCompletionDenominatorNote: string;
  offerAcceptanceRatePercent: number | null;
  offerAcceptanceDenominatorNote: string;
  averageTimeToShortlistDays: number | null;
  averageTimeToHireDays: number | null;
  aiScoreDistribution: ScoreBucketDto[];
  scoredApplicationsCount: number;
  excludedMissingOrStaleScoreCount: number;
}

export interface RecruitmentFunnelStageDto {
  stage: string;
  historicalCount: number;
  currentCount: number;
  conversionFromPreviousPercent: number | null;
}

export interface RecruitmentFunnelDto {
  stages: RecruitmentFunnelStageDto[];
  rejectedCount: number;
  withdrawnCount: number;
}

export interface JobPerformanceDto {
  jobId: string;
  jobTitle: string;
  status: string;
  moderationStatus: JobModerationStatus;
  totalApplicants: number;
  underReviewCount: number;
  shortlistedCount: number;
  interviewCount: number;
  offerCount: number;
  hiredCount: number;
  rejectedCount: number;
  createdAt: string;
}

export interface AdminDashboardDto {
  totalUsers: number;
  totalCandidates: number;
  totalRecruiters: number;
  totalAdmins: number;
  activeAccounts: number;
  suspendedAccounts: number;
  totalCompanies: number;
  pendingCompanies: number;
  verifiedCompanies: number;
  suspendedCompanies: number;
  rejectedCompanies: number;
  totalPublishedJobs: number;
  totalApplications: number;
  totalInterviews: number;
  totalHires: number;
  pendingJobReports: number;
  underReviewJobReports: number;
}

export interface NamedCountDto {
  name: string;
  count: number;
}

export interface AdminAnalyticsDto {
  userRegistrationsOverTime: TimeSeriesPointDto[];
  jobPublicationsOverTime: TimeSeriesPointDto[];
  applicationsOverTime: TimeSeriesPointDto[];
  jobsByStatus: NamedCountDto[];
  applicationsByStatus: NamedCountDto[];
}

export interface AdminUserSummaryDto {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminUserDetailDto {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  companyId: string | null;
  companyName: string | null;
  activeRefreshTokensCount: number;
}

export interface AdminCompanySummaryDto {
  id: string;
  name: string;
  industry: string | null;
  location: string | null;
  contactEmail: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected' | 'Suspended';
  recruiterCount: number;
  jobCount: number;
  publishedJobCount: number;
  createdAt: string;
}

export interface AdminCompanyDetailDto {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  location: string | null;
  companySize: string | null;
  contactEmail: string;
  verificationStatus: 'Pending' | 'Verified' | 'Rejected' | 'Suspended';
  recruiterCount: number;
  jobCount: number;
  publishedJobCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminJobSummaryDto {
  id: string;
  companyId: string;
  companyName: string;
  companyVerificationStatus: string;
  title: string;
  department: string | null;
  location: string | null;
  status: string;
  moderationStatus: JobModerationStatus;
  moderationReason: string | null;
  applicationCount: number;
  pendingReportCount: number;
  createdAt: string;
  publishedAt: string | null;
}

export interface AdminJobDetailDto extends AdminJobSummaryDto {
  description: string;
  jobType: string;
  workMode: string;
  moderatedAt: string | null;
  moderatedByUserId: string | null;
  numberOfVacancies: number;
  applicationDeadline: string | null;
}

export interface JobReportDto {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  jobStatus: string;
  jobModerationStatus: JobModerationStatus;
  reportedByUserId: string;
  reporterName: string;
  reporterEmail: string;
  reason: JobReportReason;
  description: string;
  status: JobReportStatus;
  reviewedByAdminId: string | null;
  resolutionMessage: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface AuditLogDto {
  id: string;
  actorUserId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
  correlationId: string | null;
}

export interface AdminAiOverviewDto {
  providerConfigured: boolean;
  providerName: string;
  modelName: string;
  pendingCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  totalCount: number;
  requestsUsedToday: number;
  tokensUsedToday: number;
  estimatedRemainingDailyRequests: number;
  estimatedRemainingDailyTokens: number;
  totalTokensAllTime: number;
}

export interface AdminAiJobDto {
  id: string;
  resumeId: string | null;
  jobId: string | null;
  jobType: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  attemptCount: number;
  safeErrorCode: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  retryAfter: string | null;
  canRetry: boolean;
}
