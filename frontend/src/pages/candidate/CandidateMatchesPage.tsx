import { useQuery } from '@tanstack/react-query';
import { Building2, Loader2, MapPin, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { aiService } from '../../services/aiService';

export function CandidateMatchesPage() {
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['candidate-recommendations', location, jobType, workMode, page],
    queryFn: () =>
      aiService.getRecommendations({ location, jobType, workMode, page, pageSize: 10 }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">AI Job Matches</h1>
        <p className="text-sm text-slate-500 mt-1">
          Deterministic job recommendations based on your approved profile skills, projects, and experience.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by location..."
          className="px-3 py-2 text-sm rounded-xl border border-slate-300"
        />
        <select
          value={jobType}
          onChange={(e) => {
            setJobType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Job Types</option>
          <option value="FullTime">Full-time</option>
          <option value="PartTime">Part-time</option>
          <option value="Internship">Internship</option>
          <option value="Contract">Contract</option>
        </select>
        <select
          value={workMode}
          onChange={(e) => {
            setWorkMode(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
        >
          <option value="">All Work Modes</option>
          <option value="OnSite">On-site</option>
          <option value="Hybrid">Hybrid</option>
          <option value="Remote">Remote</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">No job recommendations available yet.</p>
          <Link to="/candidate/profile" className="inline-flex px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium">
            Update Your Profile
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.items.map((rec) => (
            <div key={rec.jobId} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link to={`/candidate/jobs/${rec.jobId}`} className="text-base font-semibold text-[#111827] hover:text-[#4F46E5]">
                      {rec.title}
                    </Link>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#4F46E5]/10 text-[#4F46E5] inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {rec.relevanceScore !== null && rec.relevanceScore !== undefined
                        ? `${rec.relevanceScore}% Match`
                        : 'Insufficient Evidence'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                      Evidence: {rec.evidenceCompleteness}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {rec.companyName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {rec.location} · {rec.jobType} · {rec.workMode}
                    </span>
                  </div>
                </div>

                <Link
                  to={`/candidate/jobs/${rec.jobId}`}
                  className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-medium hover:bg-[#4338CA] shrink-0"
                >
                  View Job
                </Link>
              </div>

              <p className="text-xs text-slate-600">{rec.reason}</p>

              <div className="flex flex-wrap gap-1.5">
                {rec.matchingSkills.map((s) => (
                  <span key={s} className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs">
                    Matched: {s}
                  </span>
                ))}
                {rec.unconfirmedSkills.map((s) => (
                  <span key={s} className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs">
                    Unconfirmed: {s}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
