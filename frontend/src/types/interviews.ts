import type { SalaryPeriod } from './companyAndJob';

export type InterviewType = 'Online' | 'OnSite' | 'Phone';
export type InterviewStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'NoShow';
export type InterviewRecommendation = 'ProceedToNextRound' | 'ConsiderForOffer' | 'Hold' | 'Reject';
export type OfferStatus = 'Issued' | 'Accepted' | 'Declined' | 'Withdrawn' | 'Expired';

export interface InterviewFeedback {
  id: string;
  interviewId: string;
  recruiterProfileId: string;
  authorName: string;
  isOwnFeedback: boolean;
  technicalRating?: number | null;
  communicationRating?: number | null;
  overallRating?: number | null;
  strengths: string;
  improvementAreas: string;
  comments: string;
  recommendation: InterviewRecommendation;
  createdAt: string;
  updatedAt?: string | null;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail: string;
  interviewerName: string;
  interviewerEmail?: string | null;
  roundName: string;
  roundNumber: number;
  interviewType: InterviewType;
  scheduledStartAt: string;
  scheduledEndAt: string;
  timeZoneId: string;
  meetingUrl?: string | null;
  physicalLocation?: string | null;
  instructions?: string | null;
  status: InterviewStatus;
  cancellationReason?: string | null;
  concurrencyStamp: string;
  createdAt: string;
  feedbacks: InterviewFeedback[];
}

export interface CandidateInterview {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  roundName: string;
  roundNumber: number;
  interviewType: InterviewType;
  scheduledStartAt: string;
  scheduledEndAt: string;
  timeZoneId: string;
  meetingUrl?: string | null;
  physicalLocation?: string | null;
  instructions?: string | null;
  status: InterviewStatus;
  cancellationReason?: string | null;
}

export interface Offer {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  candidateName: string;
  positionTitle: string;
  salaryAmount?: number | null;
  salaryCurrency: string;
  salaryPeriod?: SalaryPeriod | null;
  proposedJoiningDate?: string | null;
  responseDeadline: string;
  offerMessage?: string | null;
  status: OfferStatus;
  concurrencyStamp: string;
  issuedAt: string;
  respondedAt?: string | null;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}
