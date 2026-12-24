import { useQuery } from '@tanstack/react-query';
import { Eye, Loader2, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { applicationService } from '../../services/applicationService';
import { recruiterService } from '../../services/recruiterService';
import type { ApplicationStatus } from '../../types/applications';
import { StatusBadge } from '../candidate/CandidateApplicationsPage';

export function RecruiterApplicantsPage() {
  const { id: jobId } = useParams<{ id: string }>();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ApplicationStatus | ''>('');
  const [skill, setSkill] = useState('');
  const [page, setPage] = useState(1);

  const { data: job } = useQuery({
    queryKey: ['recruiter-job', jobId],
    queryFn: () => recruiterService.getRecruiterJobById(jobId!),
    enabled: Boolean(jobId),
  });

  const { data, isLoading } = useQuery({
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">
            {job ? `Applicants — ${job.title}` : 'All Applicants'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {data ? `${data.totalCount} total applicant(s)` : 'Review and manage candidate applications.'}
          </p>
        </div>
        <Link
          to="/recruiter/pipeline"
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium"
        >
          Open Hiring Pipeline
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search candidate, headline, or job..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300"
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
          className="px-3 py-2 text-sm rounded-xl border border-slate-300"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ApplicationStatus | '');
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Applied">Applied</option>
          <option value="UnderReview">Under Review</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Rejected">Rejected</option>
          <option value="Withdrawn">Withdrawn</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
        {isLoading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No applicants match your filters.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase">
                <th className="py-3.5 px-5">Candidate</th>
                {!jobId && <th className="py-3.5 px-4">Job</th>}
                <th className="py-3.5 px-4">Skills</th>
                <th className="py-3.5 px-4">Applied</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {data.items.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-5">
                    <p className="font-medium text-[#111827]">{a.candidateName}</p>
                    <p className="text-xs text-slate-500">{a.candidateHeadline ?? a.candidateEmail}</p>
                  </td>
                  {!jobId && <td className="py-3.5 px-4 text-slate-600">{a.jobTitle}</td>}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {a.skills.slice(0, 4).map((s) => (
                        <span key={s} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">
                    {new Date(a.appliedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={a.status} />
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <Link
                      to={`/recruiter/applications/${a.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Application
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Page {data.page} of {data.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
