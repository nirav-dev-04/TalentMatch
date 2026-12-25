import { useQuery } from '@tanstack/react-query';
import { Eye, Kanban, Search, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractApiErrorMessage } from '../../services/api';
import { applicationService } from '../../services/applicationService';
import { recruiterService } from '../../services/recruiterService';
import type { ApplicationStatus } from '../../types/applications';
import {
  CardListSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';

export function RecruiterApplicantsPage() {
  const { id: jobId } = useParams<{ id: string }>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [skill, setSkill] = useState('');
  const [page, setPage] = useState(1);
  const [expandedSkills, setExpandedSkills] = useState<Record<string, boolean>>({});

  const { data: job } = useQuery({
    queryKey: ['recruiter-job', jobId],
    queryFn: () => recruiterService.getRecruiterJobById(jobId!),
    enabled: Boolean(jobId),
  });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['recruiter-applicants', jobId, search, status, skill, page],
    queryFn: () =>
      applicationService.getRecruiterApplications({
        jobId,
        search,
        status,
        skill,
        page,
        pageSize: 15,
      }),
  });

  const hasFilters = Boolean(search.trim() || status || skill.trim());

  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setSkill('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={job ? `Applicants — ${job.title}` : 'Candidates'}
        description={
          data
            ? `${data.totalCount} total applicant${data.totalCount === 1 ? '' : 's'} across your authorized openings.`
            : 'Review, filter, and evaluate candidate applications.'
        }
        actions={
          <Link
            to="/recruiter/pipeline"
            className="inline-flex items-center gap-2 rounded-xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#172B24] hover:border-[#0D8A62] hover:text-[#075E46] transition-colors"
          >
            <Kanban className="h-4 w-4" />
            Hiring Pipeline
          </Link>
        }
      />

      {/* Search & Filters */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search candidate, headline, or job..."
              className="w-full rounded-xl border border-[#DDE7E1] py-2.5 pl-10 pr-3.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
          </div>
          <input
            type="text"
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(1);
            }}
            placeholder="Filter by skill (e.g., C#, React)"
            className="rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          />
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as ApplicationStatus | '');
              setPage(1);
            }}
            aria-label="Filter by application status"
            className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="UnderReview">Under Review</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="InterviewScheduled">Interview Scheduled</option>
            <option value="InterviewCompleted">Interview Completed</option>
            <option value="OfferIssued">Offer Issued</option>
            <option value="Hired">Hired</option>
            <option value="Rejected">Rejected</option>
            <option value="Withdrawn">Withdrawn</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2.5 text-xs font-semibold text-[#64746C] hover:text-[#172B24] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>

        {/* Quick Status Triage Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { label: 'All', value: '' },
              { label: 'Applied', value: 'Applied' },
              { label: 'Under Review', value: 'UnderReview' },
              { label: 'Shortlisted', value: 'Shortlisted' },
              { label: 'Interviewing', value: 'InterviewScheduled' },
              { label: 'Offer Issued', value: 'OfferIssued' },
              { label: 'Hired', value: 'Hired' },
            ] as { label: string; value: ApplicationStatus | '' }[]
          ).map((pill) => {
            const active = status === pill.value;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => {
                  setStatus(pill.value);
                  setPage(1);
                }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#075E46] bg-[#075E46] text-white'
                    : 'border-[#DDE7E1] bg-[#F5F8F6] text-[#64746C] hover:border-[#075E46] hover:text-[#172B24]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table / Cards */}
      <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
        {isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={5} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Failed to load applicants.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title={hasFilters ? 'No candidates match your filters' : 'No applicants yet'}
              description={
                hasFilters
                  ? 'Try adjusting or clearing your search, skill, or status filters.'
                  : 'Applications will appear here once candidates apply to your published jobs.'
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-xs font-semibold text-[#172B24] hover:border-[#0D8A62] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#DDE7E1] bg-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wider text-[#64746C]">
                    <th className="py-3.5 px-5">Candidate</th>
                    {!jobId && <th className="py-3.5 px-4">Applied Position</th>}
                    <th className="py-3.5 px-4">Key Skills</th>
                    <th className="py-3.5 px-4">Applied</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE7E1] text-sm">
                  {data.items.map((a) => {
                    const initials = a.candidateName
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0].toUpperCase())
                      .join('');
                    return (
                      <tr key={a.id} className="transition-colors hover:bg-[#F5F8F6]/60">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F4EE] text-xs font-bold text-[#075E46] font-heading">
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <Link
                                to={`/recruiter/applications/${a.id}`}
                                className="font-semibold text-[#172B24] hover:text-[#075E46]"
                              >
                                {a.candidateName}
                              </Link>
                              <p className="truncate text-xs text-[#64746C]">
                                {a.candidateHeadline ?? a.candidateEmail}
                              </p>
                            </div>
                          </div>
                        </td>
                        {!jobId && (
                          <td className="py-3.5 px-4 font-medium text-[#172B24]">{a.jobTitle}</td>
                        )}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1">
                            {(expandedSkills[a.id] ? a.skills : a.skills.slice(0, 3)).map((s) => (
                              <SkillTag key={s} label={s} />
                            ))}
                            {a.skills.length > 3 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSkills((prev) => ({ ...prev, [a.id]: !prev[a.id] }))
                                }
                                className="rounded-lg border border-[#DDE7E1] bg-[#F5F8F6] px-2 py-0.5 text-xs font-semibold text-[#075E46] hover:bg-[#E8F4EE] cursor-pointer"
                              >
                                {expandedSkills[a.id] ? 'Show less' : `+${a.skills.length - 3} more`}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#64746C]">
                          {new Date(a.appliedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <SemanticStatusBadge status={a.status} />
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <Link
                            to={`/recruiter/applications/${a.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#172B24] hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Review
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#DDE7E1] lg:hidden">
              {data.items.map((a) => (
                <div key={a.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#172B24]">{a.candidateName}</p>
                      <p className="text-xs text-[#64746C]">{a.jobTitle}</p>
                    </div>
                    <SemanticStatusBadge status={a.status} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#64746C]">
                    <span>Applied {new Date(a.appliedAt).toLocaleDateString()}</span>
                    <Link
                      to={`/recruiter/applications/${a.id}`}
                      className="font-semibold text-[#075E46] hover:underline"
                    >
                      View Application
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#64746C]">
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#172B24] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#172B24] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
