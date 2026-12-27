import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Briefcase, Building2, CheckCircle2, MapPin, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { jobService } from '../../services/jobService';
import { CardListSkeleton, ErrorState } from '../ui/EmeraldPrimitives';

const quickFilters = [
  { label: 'Remote', param: 'workMode=Remote' },
  { label: 'Full-Time', param: 'jobType=FullTime' },
  { label: 'ASP.NET Core', param: 'skills=ASP.NET Core' },
  { label: 'React', param: 'skills=React' },
];

export function JobDiscoverySection() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['landing-featured-jobs'],
    queryFn: () => jobService.searchPublicJobs({ page: 1, pageSize: 3, sortBy: 'latest' }),
    retry: 1,
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    const qs = params.toString();
    navigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  return (
    <section className="border-b border-[#DDE7E1] bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-[1360px] space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Search Bar Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#075E46]">
              Live Job Discovery
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-[#172720] sm:text-3xl">
              Search verified open roles
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#075E46] hover:text-[#16866A]"
          >
            View all openings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Functional Dual-Input Search Form */}
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-2.5 rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-2.5 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1 rounded-xl bg-white border border-[#DDE7E1]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Job title, skill, or keyword"
              aria-label="Job title, skill, or keyword"
              className="h-12 w-full rounded-xl bg-transparent pl-10 pr-3.5 text-sm text-[#172720] placeholder:text-[#64746C] focus:outline-none"
            />
          </div>
          <div className="relative sm:w-64 rounded-xl bg-white border border-[#DDE7E1]">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64746C]" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or remote"
              aria-label="Location"
              className="h-12 w-full rounded-xl bg-transparent pl-10 pr-3.5 text-sm text-[#172720] placeholder:text-[#64746C] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#075E46] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#16866A] cursor-pointer"
          >
            <Search className="h-4 w-4" />
            Search Jobs
          </button>
        </form>

        {/* Quick Filters */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#64746C]">Quick filters:</span>
          {quickFilters.map((qf) => (
            <Link
              key={qf.label}
              to={`/jobs?${qf.param}`}
              className="rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-3 py-1.5 font-medium text-[#172720] transition-colors hover:border-[#075E46] hover:bg-[#E8F3ED] hover:text-[#075E46]"
            >
              {qf.label}
            </Link>
          ))}
        </div>

        {/* Live Featured Published Openings (Real API Data) */}
        {isLoading ? (
          <CardListSkeleton count={1} />
        ) : isError ? (
          <ErrorState
            message="Unable to load current job openings right now."
            onRetry={() => void refetch()}
          />
        ) : !data || data.items.length === 0 ? (
          <div className="rounded-2xl border border-[#DDE7E1] bg-[#F7F7F2] p-8 text-center">
            <Briefcase className="mx-auto h-7 w-7 text-[#075E46]" />
            <p className="mt-2 font-heading text-base font-bold text-[#172720]">
              No published roles available right now
            </p>
            <p className="mt-1 text-sm text-[#64746C]">
              Check back soon or browse the job directory as verified companies publish openings.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {data.items.map((job) => (
              <Link
                key={job.id}
                to={`/jobs/${job.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-colors hover:border-[#075E46]"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3ED] font-heading text-xs font-extrabold text-[#075E46]">
                      {job.companyName.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                      <CheckCircle2 className="h-3 w-3 text-[#16866A]" />
                      Verified
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-base font-bold text-[#172720] group-hover:text-[#075E46]">
                      {job.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64746C]">
                      <span className="inline-flex items-center gap-1 font-medium text-[#172720]">
                        <Building2 className="h-3.5 w-3.5" />
                        {job.companyName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#DDE7E1] pt-3 text-xs">
                  <span className="text-[#64746C]">
                    {job.jobType} · {job.workMode}
                  </span>
                  <span className="font-semibold text-[#075E46]">View Role →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
