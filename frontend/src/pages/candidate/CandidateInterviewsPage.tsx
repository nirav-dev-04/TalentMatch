import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, ExternalLink, MapPin, Phone, Video } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';

export function CandidateInterviewsPage() {
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  const { data: interviews = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-interviews'],
    queryFn: interviewService.getCandidateInterviews,
  });

  const now = new Date();
  const upcoming = interviews.filter(
    (i) => i.status === 'Scheduled' && new Date(i.scheduledEndAt) >= now
  );
  const past = interviews.filter(
    (i) => i.status !== 'Scheduled' || new Date(i.scheduledEndAt) < now
  );

  const visibleList = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Interviews"
        description="View your upcoming and past interview schedules in your local timezone."
      />

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-[#DDE7E1] bg-white p-1">
        <button
          type="button"
          onClick={() => setTab('upcoming')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'upcoming'
              ? 'bg-[#075E46] text-white'
              : 'text-[#64746C] hover:text-[#172B24]'
          }`}
        >
          Upcoming ({upcoming.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('past')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'past'
              ? 'bg-[#075E46] text-white'
              : 'text-[#64746C] hover:text-[#172B24]'
          }`}
        >
          Past &amp; Completed ({past.length})
        </button>
      </div>

      {isLoading ? (
        <CardListSkeleton count={3} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load interviews.')}
          onRetry={() => void refetch()}
        />
      ) : visibleList.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={tab === 'upcoming' ? 'No upcoming interviews scheduled' : 'No past interviews yet'}
          description="When a recruiter schedules an interview round for your shortlisted application, it will appear here."
          action={
            <Link
              to="/candidate/applications"
              className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
            >
              View Applications
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleList.map((i) => (
            <div
              key={i.id}
              className="rounded-2xl border border-[#DDE7E1] bg-white p-5 space-y-3 transition-colors hover:border-[#0D8A62]"
            >
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-heading text-base font-bold text-[#172B24]">
                    {i.jobTitle} — {i.roundName} (Round {i.roundNumber})
                  </h2>
                  <p className="text-xs font-medium text-[#64746C]">{i.companyName}</p>
                </div>
                <SemanticStatusBadge status={i.status} />
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-3 text-xs text-[#172B24]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#075E46]" />
                  {new Date(i.scheduledStartAt).toLocaleString()}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#075E46]" />
                  Ends {new Date(i.scheduledEndAt).toLocaleTimeString()} ({i.timeZoneId})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {i.interviewType === 'Online' ? (
                    <Video className="h-3.5 w-3.5 text-[#075E46]" />
                  ) : i.interviewType === 'OnSite' ? (
                    <MapPin className="h-3.5 w-3.5 text-[#075E46]" />
                  ) : (
                    <Phone className="h-3.5 w-3.5 text-[#075E46]" />
                  )}
                  {i.interviewType}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1 text-[#64746C]">
                  {i.physicalLocation && (
                    <p>
                      <strong className="text-[#172B24]">Location:</strong> {i.physicalLocation}
                    </p>
                  )}
                  {i.instructions && (
                    <p>
                      <strong className="text-[#172B24]">Instructions:</strong> {i.instructions}
                    </p>
                  )}
                  {i.cancellationReason && (
                    <p className="text-[#DC2626]">
                      <strong>Cancellation Reason:</strong> {i.cancellationReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {i.meetingUrl && i.status === 'Scheduled' && (
                    <a
                      href={i.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Join Interview
                    </a>
                  )}
                  <Link
                    to={`/candidate/applications/${i.applicationId}`}
                    className="rounded-xl border border-[#DDE7E1] px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
                  >
                    Application
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
