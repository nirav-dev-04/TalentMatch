import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { candidateService } from '../../services/candidateService';
import { recruiterService } from '../../services/recruiterService';
import type { JobSkillInput } from '../../types/companyAndJob';
import type { GeneratedJobDescription } from '../../types/ai';
import { useToast } from '../../components/ui/ToastContext';
import { PageHeader, SkillTag, StatGridSkeleton } from '../../components/ui/EmeraldPrimitives';

const jobWizardSchema = z.object({
  title: z.string().trim().min(2, 'Job title is required.').max(160),
  department: z.string().max(100),
  location: z.string().trim().min(2, 'Location is required.').max(120),
  jobType: z.enum(['FullTime', 'PartTime', 'Internship', 'Contract']),
  workMode: z.enum(['OnSite', 'Hybrid', 'Remote']),
  experienceLevel: z.enum(['Fresher', 'Junior', 'MidLevel', 'Senior']),
  numberOfVacancies: z.number().int().min(1, 'At least 1 vacancy is required.'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(5000),
  responsibilities: z.string().max(4000),
  qualifications: z.string().max(3000),
  minimumExperienceYears: z.string(),
  maximumExperienceYears: z.string(),
  minimumSalary: z.string(),
  maximumSalary: z.string(),
  salaryCurrency: z.string().max(10),
  salaryPeriod: z.enum(['', 'Monthly', 'Annual']),
  applicationDeadline: z.string(),
});

type JobWizardValues = z.infer<typeof jobWizardSchema>;

const STEPS = [
  'Basic Information',
  'Description & AI',
  'Skills & Requirements',
  'Compensation & Deadline',
  'Preview & Submit',
];

export function RecruiterJobWizardPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();

  const [step, setStep] = useState(0);
  const [skills, setSkills] = useState<JobSkillInput[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillIsRequired, setSkillIsRequired] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // AI Job Description Generator state (reviewed before applying)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiDraft, setAiDraft] = useState<GeneratedJobDescription | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const { data: existingJob, isLoading: loadingJob } = useQuery({
    queryKey: ['recruiter-job', id],
    queryFn: () => recruiterService.getRecruiterJobById(id!),
    enabled: isEditing,
  });

  const { data: catalogSkills = [] } = useQuery({
    queryKey: ['skills-catalog', skillInput],
    queryFn: () => candidateService.searchSkills(skillInput),
  });

  const {
    register,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors, isDirty },
  } = useForm<JobWizardValues>({
    resolver: zodResolver(jobWizardSchema),
    defaultValues: {
      title: '',
      department: '',
      location: '',
      jobType: 'FullTime',
      workMode: 'Hybrid',
      experienceLevel: 'Junior',
      numberOfVacancies: 1,
      description: '',
      responsibilities: '',
      qualifications: '',
      minimumExperienceYears: '',
      maximumExperienceYears: '',
      minimumSalary: '',
      maximumSalary: '',
      salaryCurrency: 'INR',
      salaryPeriod: 'Annual',
      applicationDeadline: '',
    },
  });

  useEffect(() => {
    if (existingJob) {
      reset({
        title: existingJob.title,
        department: existingJob.department ?? '',
        location: existingJob.location,
        jobType: existingJob.jobType,
        workMode: existingJob.workMode,
        experienceLevel: existingJob.experienceLevel,
        numberOfVacancies: existingJob.numberOfVacancies,
        description: existingJob.description,
        responsibilities: existingJob.responsibilities ?? '',
        qualifications: existingJob.qualifications ?? '',
        minimumExperienceYears: existingJob.minimumExperienceYears?.toString() ?? '',
        maximumExperienceYears: existingJob.maximumExperienceYears?.toString() ?? '',
        minimumSalary: existingJob.minimumSalary?.toString() ?? '',
        maximumSalary: existingJob.maximumSalary?.toString() ?? '',
        salaryCurrency: existingJob.salaryCurrency || 'INR',
        salaryPeriod: existingJob.salaryPeriod ?? 'Annual',
        applicationDeadline: existingJob.applicationDeadline
          ? existingJob.applicationDeadline.slice(0, 10)
          : '',
      });
      setSkills(
        existingJob.skills.map((s) => ({
          skillId: s.skillId,
          skillName: s.name,
          isRequired: s.isRequired,
        }))
      );
    }
  }, [existingJob, reset]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const values = watch();

  const addSkill = (item: JobSkillInput) => {
    const label = (item.skillName ?? '').trim().toLowerCase();
    if (!label && !item.skillId) return;
    const exists = skills.some(
      (s) =>
        (item.skillId && s.skillId === item.skillId) ||
        (label && s.skillName?.trim().toLowerCase() === label)
    );
    if (!exists) {
      setSkills((prev) => [...prev, item]);
    }
    setSkillInput('');
  };

  const handleGenerateJd = async () => {
    if (aiLoading) return;
    setAiError(null);
    setAiLoading(true);
    try {
      const generated = await aiService.generateJobDescription({
        jobTitle: values.title || 'Software Engineer',
        department: values.department || undefined,
        requiredSkills: skills.filter((s) => s.isRequired && s.skillName).map((s) => s.skillName!),
        preferredSkills: skills.filter((s) => !s.isRequired && s.skillName).map((s) => s.skillName!),
        experienceLevel: values.experienceLevel,
        workMode: values.workMode,
      });
      setAiDraft(generated);
      showToast('AI draft ready for review.', 'success');
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Unable to generate description.');
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiDraft = () => {
    if (!aiDraft) return;
    setValue('description', aiDraft.description, { shouldValidate: true, shouldDirty: true });
    setValue('responsibilities', aiDraft.responsibilities, { shouldDirty: true });
    setValue('qualifications', aiDraft.qualifications, { shouldDirty: true });
    for (const s of aiDraft.suggestedSkills) {
      addSkill({ skillName: s, isRequired: true });
    }
    setAiDraft(null);
    showToast('AI draft applied to job form.', 'success');
  };

  const handleExtractRequirements = async () => {
    if (!id || aiLoading) return;
    setAiError(null);
    setAiLoading(true);
    try {
      const extracted = await aiService.extractJobRequirements(id, values.description);
      if (extracted.responsibilities) setValue('responsibilities', extracted.responsibilities, { shouldDirty: true });
      if (extracted.qualifications) setValue('qualifications', extracted.qualifications, { shouldDirty: true });
      if (extracted.minimumExperienceYears !== null && extracted.minimumExperienceYears !== undefined) {
        setValue('minimumExperienceYears', String(extracted.minimumExperienceYears), { shouldDirty: true });
      }
      for (const s of extracted.requiredSkills) addSkill({ skillName: s, isRequired: true });
      for (const s of extracted.preferredSkills) addSkill({ skillName: s, isRequired: false });
      showToast('Requirements extracted into form fields.', 'success');
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'AI requirement extraction is unavailable.');
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleNext = async () => {
    setApiError(null);
    if (step === 0) {
      const ok = await trigger([
        'title',
        'location',
        'jobType',
        'workMode',
        'experienceLevel',
        'numberOfVacancies',
      ]);
      if (!ok) return;
    } else if (step === 1) {
      const ok = await trigger(['description']);
      if (!ok) return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const saveJob = async (publishAfterSave: boolean) => {
    if (submitting) return;
    const valid = await trigger();
    if (!valid) {
      setApiError('Please resolve validation errors before submitting.');
      return;
    }

    setApiError(null);
    setSubmitting(true);
    try {
      const payload = {
        title: values.title,
        department: values.department || undefined,
        description: values.description,
        responsibilities: values.responsibilities || undefined,
        qualifications: values.qualifications || undefined,
        jobType: values.jobType,
        workMode: values.workMode,
        experienceLevel: values.experienceLevel,
        minimumExperienceYears: values.minimumExperienceYears
          ? Number(values.minimumExperienceYears)
          : null,
        maximumExperienceYears: values.maximumExperienceYears
          ? Number(values.maximumExperienceYears)
          : null,
        location: values.location,
        minimumSalary: values.minimumSalary ? Number(values.minimumSalary) : null,
        maximumSalary: values.maximumSalary ? Number(values.maximumSalary) : null,
        salaryCurrency: values.salaryCurrency || 'INR',
        salaryPeriod: values.salaryPeriod ? values.salaryPeriod : null,
        numberOfVacancies: Number(values.numberOfVacancies),
        applicationDeadline: values.applicationDeadline
          ? new Date(`${values.applicationDeadline}T23:59:59Z`).toISOString()
          : null,
        skills,
      };

      const saved = isEditing
        ? await recruiterService.updateJob(id!, payload)
        : await recruiterService.createDraftJob(payload);

      if (publishAfterSave) {
        await recruiterService.publishJob(saved.id);
      }

      void queryClient.invalidateQueries({ queryKey: ['recruiter-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
      showToast(
        publishAfterSave ? 'Job saved and published.' : 'Job draft saved.',
        'success'
      );
      navigate(`/recruiter/jobs/${saved.id}`, { replace: true });
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Failed to save job.');
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (isEditing && loadingJob) {
    return (
      <div className="max-w-4xl space-y-6">
        <StatGridSkeleton />
      </div>
    );
  }

  const requiredSkills = skills.filter((s) => s.isRequired);
  const preferredSkills = skills.filter((s) => !s.isRequired);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64746C] hover:text-[#075E46]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Jobs
        </Link>
      </div>

      <PageHeader
        title={isEditing ? 'Edit Job Opening' : 'Create Job Opening'}
        description="Complete each step to craft an accurate, candidate-ready job listing."
      />

      {/* Stepper */}
      <nav aria-label="Job creation progress" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const completed = idx < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx <= step) setStep(idx);
              }}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#075E46] bg-[#E8F4EE] text-[#075E46]'
                  : completed
                    ? 'border-[#0D8A62]/30 bg-white text-[#172B24] cursor-pointer hover:border-[#075E46]'
                    : 'border-[#DDE7E1] bg-white text-[#64746C] opacity-70'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  active
                    ? 'bg-[#075E46] text-white'
                    : completed
                      ? 'bg-[#0D8A62] text-white'
                      : 'bg-[#F5F8F6] text-[#64746C]'
                }`}
              >
                {completed ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {apiError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Step Card */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-5"
          >
            {step === 0 && (
              <div className="space-y-4">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Step 1 — Basic Job Information
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Job Title <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Junior ASP.NET Core Developer"
                      {...register('title')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                    />
                    {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title.message}</p>}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Department</label>
                    <input
                      type="text"
                      placeholder="Engineering"
                      {...register('department')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Location <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ahmedabad, India"
                      {...register('location')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                    />
                    {errors.location && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.location.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Number of Vacancies <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      {...register('numberOfVacancies', { valueAsNumber: true })}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                    />
                    {errors.numberOfVacancies && (
                      <p className="mt-1 text-xs text-[#DC2626]">{errors.numberOfVacancies.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Employment Type</label>
                    <select
                      {...register('jobType')}
                      className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
                    >
                      <option value="FullTime">Full-Time</option>
                      <option value="PartTime">Part-Time</option>
                      <option value="Internship">Internship</option>
                      <option value="Contract">Contract</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Work Mode</label>
                    <select
                      {...register('workMode')}
                      className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
                    >
                      <option value="OnSite">On-Site</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Experience Level</label>
                    <select
                      {...register('experienceLevel')}
                      className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
                    >
                      <option value="Fresher">Fresher</option>
                      <option value="Junior">Junior</option>
                      <option value="MidLevel">Mid-Level</option>
                      <option value="Senior">Senior</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#DDE7E1] pb-4">
                  <div>
                    <h2 className="font-heading text-base font-bold text-[#172B24]">
                      Step 2 — Description &amp; Responsibilities
                    </h2>
                    <p className="text-xs text-[#64746C]">
                      Write your job description or generate a draft with AI for your review.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={handleGenerateJd}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                    >
                      {aiLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      {aiLoading ? 'Generating job description...' : 'Generate with AI'}
                    </button>
                    {isEditing && (
                      <button
                        type="button"
                        disabled={aiLoading || !values.description}
                        onClick={handleExtractRequirements}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2 text-xs font-semibold text-[#172B24] hover:border-[#075E46] disabled:opacity-60 cursor-pointer"
                      >
                        Extract Requirements
                      </button>
                    )}
                  </div>
                </div>

                {aiError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626] flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                )}

                {aiDraft && (
                  <div className="rounded-2xl border border-[#0D8A62]/30 bg-[#E8F4EE]/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#075E46]">
                        <Sparkles className="h-3.5 w-3.5" />
                        Draft ready for review — edit or apply to your form
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleGenerateJd}
                          disabled={aiLoading}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDE7E1] bg-white px-2.5 py-1 text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" /> Regenerate
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiDraft(null)}
                          className="rounded-lg px-2.5 py-1 text-xs font-medium text-[#64746C] hover:text-[#172B24] cursor-pointer"
                        >
                          Discard
                        </button>
                        <button
                          type="button"
                          onClick={applyAiDraft}
                          className="rounded-lg bg-[#075E46] px-3 py-1 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                        >
                          Accept &amp; Apply
                        </button>
                      </div>
                    </div>
                    <div className="rounded-xl bg-white border border-[#DDE7E1] p-3 text-xs text-[#172B24] space-y-2 max-h-56 overflow-y-auto">
                      <p className="font-semibold">Description Preview:</p>
                      <p className="text-[#64746C] whitespace-pre-line">{aiDraft.description}</p>
                      {aiDraft.suggestedSkills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {aiDraft.suggestedSkills.map((s) => (
                            <SkillTag key={s} label={s} variant="matched" />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                    Job Description <span className="text-[#DC2626]">*</span>
                  </label>
                  <textarea
                    rows={5}
                    placeholder="Describe the role, team, and impact..."
                    {...register('description')}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-[#DC2626]">{errors.description.message}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                    Responsibilities
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Key responsibilities..."
                    {...register('responsibilities')}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                    Qualifications
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Required education, experience, and qualifications..."
                    {...register('qualifications')}
                    className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
                  />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Step 3 — Skills &amp; Experience Requirements
                </h2>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    placeholder="Add a skill (e.g., C#, React, PostgreSQL)..."
                    className="flex-1 rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none"
                  />
                  <select
                    value={skillIsRequired ? 'required' : 'preferred'}
                    onChange={(e) => setSkillIsRequired(e.target.value === 'required')}
                    aria-label="Skill requirement type"
                    className="rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm text-[#172B24]"
                  >
                    <option value="required">Required</option>
                    <option value="preferred">Preferred</option>
                  </select>
                  <button
                    type="button"
                    disabled={!skillInput.trim()}
                    onClick={() => addSkill({ skillName: skillInput.trim(), isRequired: skillIsRequired })}
                    className="rounded-xl bg-[#075E46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-50 cursor-pointer"
                  >
                    Add Skill
                  </button>
                </div>

                {catalogSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {catalogSkills.slice(0, 10).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          addSkill({ skillId: s.id, skillName: s.name, isRequired: skillIsRequired })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DDE7E1] bg-[#F5F8F6] px-2.5 py-1 text-xs text-[#64746C] hover:border-[#075E46] hover:text-[#075E46] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" /> {s.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/50 p-4 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#075E46]">
                      Required Skills ({requiredSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {requiredSkills.length === 0 ? (
                        <span className="text-xs text-[#64746C]">None added yet</span>
                      ) : (
                        requiredSkills.map((s, i) => (
                          <span
                            key={`${s.skillName}-${i}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D8A62]/25 bg-[#E8F4EE] px-2.5 py-1 text-xs font-semibold text-[#075E46]"
                          >
                            {s.skillName}
                            <button
                              type="button"
                              onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                              className="hover:text-[#DC2626] cursor-pointer"
                              aria-label={`Remove ${s.skillName}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/50 p-4 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64746C]">
                      Preferred Skills ({preferredSkills.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {preferredSkills.length === 0 ? (
                        <span className="text-xs text-[#64746C]">None added yet</span>
                      ) : (
                        preferredSkills.map((s, i) => (
                          <span
                            key={`${s.skillName}-${i}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDE7E1] bg-white px-2.5 py-1 text-xs font-medium text-[#172B24]"
                          >
                            {s.skillName}
                            <button
                              type="button"
                              onClick={() => setSkills((prev) => prev.filter((item) => item !== s))}
                              className="hover:text-[#DC2626] cursor-pointer"
                              aria-label={`Remove ${s.skillName}`}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Minimum Experience (Years)
                    </label>
                    <input
                      type="number"
                      min={0}
                      {...register('minimumExperienceYears')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Maximum Experience (Years)
                    </label>
                    <input
                      type="number"
                      min={0}
                      {...register('maximumExperienceYears')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Step 4 — Compensation &amp; Application Deadline
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Minimum Salary (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      {...register('minimumSalary')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Maximum Salary (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      {...register('maximumSalary')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Currency</label>
                    <input
                      type="text"
                      {...register('salaryCurrency')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Salary Period</label>
                    <select
                      {...register('salaryPeriod')}
                      className="w-full rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="">Not specified</option>
                      <option value="Annual">Annual</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
                      Application Deadline
                    </label>
                    <input
                      type="date"
                      {...register('applicationDeadline')}
                      className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-5">
                <h2 className="font-heading text-base font-bold text-[#172B24]">
                  Step 5 — Candidate-Facing Preview &amp; Submit
                </h2>
                <div className="rounded-2xl border border-[#DDE7E1] bg-[#F5F8F6] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-[#172B24]">
                        {values.title || 'Untitled Job'}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-[#64746C]">
                        <MapPin className="h-3.5 w-3.5" /> {values.location || 'Location'} · {values.jobType} ·{' '}
                        {values.workMode} · {values.experienceLevel}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E8F4EE] px-3 py-1 text-xs font-semibold text-[#075E46]">
                      {values.numberOfVacancies} Opening{values.numberOfVacancies === 1 ? '' : 's'}
                    </span>
                  </div>

                  <p className="text-sm text-[#172B24]/85 whitespace-pre-line">{values.description}</p>

                  {skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {skills.map((s, idx) => (
                        <SkillTag
                          key={`${s.skillName}-${idx}`}
                          label={s.skillName || 'Skill'}
                          variant={s.isRequired ? 'required' : 'preferred'}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Footer Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#DDE7E1] pt-5">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-xl border border-[#DDE7E1] px-4 py-2 text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6] disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>

          <div className="flex flex-wrap gap-2.5">
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="rounded-xl bg-[#075E46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
              >
                Continue
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => saveJob(false)}
                  className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-sm font-semibold text-[#172B24] hover:bg-[#F5F8F6] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => saveJob(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Publishing...' : 'Publish Job'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
