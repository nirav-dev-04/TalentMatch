import {
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useMotionPreferences } from '../../hooks/useMotionPreferences';
import { fadeInUpVariants, MOTION_DURATIONS, MOTION_EASE } from '../../lib/motionVariants';
import type { PublicJob } from '../../types/companyAndJob';
import { SkillTag } from '../ui/EmeraldPrimitives';

interface JobResultCardProps {
  job: PublicJob;
  detailPath: string;
  returnSearch?: string;
  canSave: boolean;
  isSavePending?: boolean;
  onToggleSave: () => void;
}

export function JobResultCard({
  job,
  detailPath,
  returnSearch,
  canSave,
  isSavePending = false,
  onToggleSave,
}: JobResultCardProps) {
  const { prefersReducedMotion } = useMotionPreferences();

  // Deduplicate skills by normalizedName while keeping order
  const seenSkills = new Set<string>();
  const uniqueSkills = job.skills.filter((s) => {
    const key = (s.normalizedName || s.name).toLowerCase();
    if (seenSkills.has(key)) return false;
    seenSkills.add(key);
    return true;
  });

  const visibleSkills = uniqueSkills.slice(0, 5);
  const overflowCount = Math.max(0, uniqueSkills.length - visibleSkills.length);

  return (
    <motion.article
      variants={prefersReducedMotion ? undefined : fadeInUpVariants}
      transition={{ duration: MOTION_DURATIONS.section, ease: MOTION_EASE }}
      className="group rounded-2xl border border-[#DDE7E1] bg-white p-5 transition-all hover:border-[#075E46] hover:shadow-sm"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#DDE7E1] bg-[#E8F3ED] font-heading text-sm font-extrabold text-[#075E46]">
            {job.companyName.slice(0, 2).toUpperCase()}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={detailPath}
                state={returnSearch ? { returnSearch } : undefined}
                className="font-heading text-lg font-bold text-[#172720] group-hover:text-[#075E46]"
              >
                {job.title}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F3ED] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                <CheckCircle2 className="h-3 w-3 text-[#14966D]" />
                Verified
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[#64746C]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#172720]">
                <Building2 className="h-3.5 w-3.5 text-[#075E46]" />
                {job.companyName}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {job.location}
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5" />
                {job.jobType} · {job.workMode} · {job.experienceLevel}
              </span>
              {job.publishedAt && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(job.publishedAt).toLocaleDateString()}
                </span>
              )}
            </div>

            {(job.minimumSalary || job.maximumSalary) && (
              <p className="text-xs font-bold text-[#075E46]">
                {job.salaryCurrency} {job.minimumSalary?.toLocaleString() ?? 0} –{' '}
                {job.maximumSalary?.toLocaleString() ?? 0}
                {job.salaryPeriod ? ` (${job.salaryPeriod})` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {canSave && (
            <button
              type="button"
              disabled={isSavePending}
              onClick={onToggleSave}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                job.isSaved
                  ? 'border-[#075E46] bg-[#E8F3ED] text-[#075E46]'
                  : 'border-[#DDE7E1] bg-white text-[#64746C] hover:border-[#075E46] hover:text-[#172720]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {job.isSaved ? 'Saved' : 'Save'}
            </button>
          )}
          <Link
            to={detailPath}
            state={returnSearch ? { returnSearch } : undefined}
            className="rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16866A]"
          >
            View Details
          </Link>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#64746C]">{job.description}</p>

      {visibleSkills.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[#DDE7E1]/70 pt-3">
          {visibleSkills.map((s) => (
            <SkillTag
              key={s.skillId}
              label={s.name}
              variant={s.isRequired ? 'required' : 'preferred'}
            />
          ))}
          {overflowCount > 0 && (
            <span className="rounded-lg border border-[#DDE7E1] bg-[#F7F7F2] px-2 py-1 text-[11px] font-semibold text-[#64746C]">
              +{overflowCount} more
            </span>
          )}
        </div>
      )}
    </motion.article>
  );
}
