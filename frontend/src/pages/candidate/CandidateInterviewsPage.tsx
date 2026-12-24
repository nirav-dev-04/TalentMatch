import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, ExternalLink, Loader2, MapPin, Phone, Video } from 'lucide-react';
import { interviewService } from '../../services/interviewService';

export function CandidateInterviewsPage() {
  const { data: interviews = [], isLoading } = useQuery({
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

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">My Interviews</h1>
        <p className="text-sm text-slate-500 mt-1">
          View your upcoming and past interview schedules in your local timezone.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#111827]">Upcoming Interviews ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No upcoming interviews scheduled.
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((i) => (
              <div key={i.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#111827]">
                      {i.jobTitle} — {i.roundName} (Round {i.roundNumber})
                    </h3>
                    <p className="text-xs text-slate-500">{i.companyName}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#4F46E5]/10 text-[#4F46E5] w-fit">
                    {i.status}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {new Date(i.scheduledStartAt).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Ends {new Date(i.scheduledEndAt).toLocaleTimeString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {i.interviewType === 'Online' ? (
                      <Video className="w-3.5 h-3.5 text-slate-400" />
                    ) : i.interviewType === 'OnSite' ? (
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {i.interviewType}
                  </span>
                </div>

                {i.meetingUrl && (
                  <a
                    href={i.meetingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Join Meeting
                  </a>
                )}
                {i.physicalLocation && (
                  <p className="text-xs text-slate-600">
                    <strong>Location:</strong> {i.physicalLocation}
                  </p>
                )}
                {i.instructions && (
                  <p className="text-xs text-slate-500">
                    <strong>Instructions:</strong> {i.instructions}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#111827]">Past Interviews ({past.length})</h2>
        {past.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            No past interviews.
          </div>
        ) : (
          <div className="space-y-3">
            {past.map((i) => (
              <div key={i.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#111827]">
                    {i.jobTitle} — {i.roundName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {i.companyName} · {new Date(i.scheduledStartAt).toLocaleString()}
                  </p>
                  {i.cancellationReason && (
                    <p className="text-xs text-[#DC2626] mt-1">Reason: {i.cancellationReason}</p>
                  )}
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                  {i.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
