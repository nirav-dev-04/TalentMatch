import { apiClient } from './api';
import type { PagedResult } from '../types/companyAndJob';
import type {
  AppNotification,
  CandidateInterview,
  Interview,
  InterviewFeedback,
  InterviewRecommendation,
  InterviewStatus,
  InterviewType,
  Offer,
} from '../types/interviews';

export const interviewService = {
  schedule: async (
    applicationId: string,
    payload: {
      interviewerName: string;
      interviewerEmail?: string;
      roundName: string;
      roundNumber: number;
      interviewType: InterviewType;
      scheduledStartAt: string;
      scheduledEndAt: string;
      timeZoneId?: string;
      meetingUrl?: string;
      physicalLocation?: string;
      instructions?: string;
    }
  ): Promise<Interview> =>
    (await apiClient.post<Interview>(`/api/applications/${applicationId}/interviews`, payload)).data,

  getRecruiterInterviews: async (params: {
    jobId?: string;
    status?: InterviewStatus | '';
    upcomingOnly?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<Interview>> =>
    (
      await apiClient.get<PagedResult<Interview>>('/api/recruiter/interviews', {
        params: {
          jobId: params.jobId || undefined,
          status: params.status || undefined,
          upcomingOnly: params.upcomingOnly,
          page: params.page ?? 1,
          pageSize: params.pageSize ?? 20,
        },
      })
    ).data,

  reschedule: async (
    interviewId: string,
    payload: {
      scheduledStartAt: string;
      scheduledEndAt: string;
      meetingUrl?: string;
      physicalLocation?: string;
      instructions?: string;
      expectedConcurrencyStamp?: string;
    }
  ): Promise<Interview> =>
    (await apiClient.put<Interview>(`/api/interviews/${interviewId}`, payload)).data,

  cancel: async (interviewId: string, cancellationReason?: string): Promise<Interview> =>
    (await apiClient.patch<Interview>(`/api/interviews/${interviewId}/cancel`, { cancellationReason })).data,

  complete: async (interviewId: string): Promise<Interview> =>
    (await apiClient.patch<Interview>(`/api/interviews/${interviewId}/complete`)).data,

  markNoShow: async (interviewId: string): Promise<Interview> =>
    (await apiClient.patch<Interview>(`/api/interviews/${interviewId}/no-show`)).data,

  getCandidateInterviews: async (): Promise<CandidateInterview[]> =>
    (await apiClient.get<CandidateInterview[]>('/api/candidates/me/interviews')).data,

  addFeedback: async (
    interviewId: string,
    payload: {
      technicalRating?: number;
      communicationRating?: number;
      overallRating?: number;
      strengths: string;
      improvementAreas: string;
      comments: string;
      recommendation: InterviewRecommendation;
    }
  ): Promise<InterviewFeedback> =>
    (await apiClient.post<InterviewFeedback>(`/api/interviews/${interviewId}/feedback`, payload)).data,

  issueOffer: async (
    applicationId: string,
    payload: {
      positionTitle: string;
      salaryAmount?: number | null;
      salaryCurrency: string;
      salaryPeriod?: 'Monthly' | 'Annual' | null;
      proposedJoiningDate?: string | null;
      responseDeadline: string;
      offerMessage?: string;
    }
  ): Promise<Offer> =>
    (await apiClient.post<Offer>(`/api/applications/${applicationId}/offers`, payload)).data,

  getApplicationOffers: async (applicationId: string): Promise<Offer[]> =>
    (await apiClient.get<Offer[]>(`/api/applications/${applicationId}/offers`)).data,

  getCandidateOffers: async (): Promise<Offer[]> =>
    (await apiClient.get<Offer[]>('/api/candidates/me/offers')).data,

  acceptOffer: async (offerId: string): Promise<Offer> =>
    (await apiClient.patch<Offer>(`/api/offers/${offerId}/accept`)).data,

  declineOffer: async (offerId: string): Promise<Offer> =>
    (await apiClient.patch<Offer>(`/api/offers/${offerId}/decline`)).data,

  withdrawOffer: async (offerId: string): Promise<Offer> =>
    (await apiClient.patch<Offer>(`/api/offers/${offerId}/withdraw`)).data,

  confirmHire: async (applicationId: string): Promise<void> => {
    await apiClient.patch(`/api/applications/${applicationId}/confirm-hire`);
  },

  getNotifications: async (unreadOnly = false, page = 1, pageSize = 15): Promise<PagedResult<AppNotification>> =>
    (
      await apiClient.get<PagedResult<AppNotification>>('/api/notifications', {
        params: { unreadOnly: unreadOnly || undefined, page, pageSize },
      })
    ).data,

  getUnreadCount: async (): Promise<number> =>
    (await apiClient.get<{ unreadCount: number }>('/api/notifications/unread-count')).data.unreadCount,

  markNotificationRead: async (id: string): Promise<void> => {
    await apiClient.patch(`/api/notifications/${id}/read`);
  },

  markAllNotificationsRead: async (): Promise<void> => {
    await apiClient.patch('/api/notifications/read-all');
  },
};
