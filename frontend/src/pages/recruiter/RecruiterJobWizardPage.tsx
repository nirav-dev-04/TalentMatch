import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, Loader2, Plus, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { candidateService } from '../../services/candidateService';
import { recruiterService } from '../../services/recruiterService';
import type { JobSkillInput } from '../../types/companyAndJob';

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
  'Description & Responsibilities',
  'Skills & Requirements',
  'Review & Submit',
];

export function RecruiterJobWizardPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(0);
  const [skills, setSkills] = useState<JobSkillInput[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillIsRequired, setSkillIsRequired] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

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
    handleSubmit,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors },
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

  const values = watch();

  const handleGenerateJd = async () => {
    setApiError(null);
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
      setValue('description', generated.description, { shouldValidate: true });
      setValue('responsibilities', generated.responsibilities);
      setValue('qualifications', generated.qualifications);
      for (const s of generated.suggestedSkills) {
        addSkill({ skillName: s, isRequired: true });
      }
    } catch (err) {
      setApiError(extractApiErrorMessage(err, 'AI job description generation is unavailable.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleExtractRequirements = async () => {
    if (!id) return;
    setApiError(null);
    setAiLoading(true);
    try {
      const extracted = await aiService.extractJobRequirements(id, values.description);
      if (extracted.responsibilities) setValue('responsibilities', extracted.responsibilities);
      if (extracted.qualifications) setValue('qualifications', extracted.qualifications);
      if (extracted.minimumExperienceYears !== null && extracted.minimumExperienceYears !== undefined) {
        setValue('minimumExperienceYears', String(extracted.minimumExperienceYears));
      }
      for (const s of extracted.requiredSkills) addSkill({ skillName: s, isRequired: true });
      for (const s of extracted.preferredSkills) addSkill({ skillName: s, isRequired: false });
    } catch (err) {
      setApiError(extractApiErrorMessage(err, 'AI requirement extraction is unavailable.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleNext = async () => {
    setApiError(null);
    if (step === 0) {
      const ok = await trigger(['title', 'location', 'jobType', 'workMode', 'experienceLevel', 'numberOfVacancies']);
      if (!ok) return;
    } else if (step === 1) {
      const ok = await trigger(['description']);
      if (!ok) return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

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

  const saveJob = async (publishAfterSave: boolean) => {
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
        minimumExperienceYears: values.minimumExperienceYears ? Number(values.minimumExperienceYears) : null,
        maximumExperienceYears: values.maximumExperienceYears ? Number(values.maximumExperienceYears) : null,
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
      navigate(`/recruiter/jobs/${saved.id}`, { replace: true });
    } catch (err) {
      setApiError(extractApiErrorMessage(err, 'Failed to save job.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (isEditing && loadingJob) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">
          {isEditing ? 'Edit Job Posting' : 'Create Job Posting'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Step {step + 1} of {STEPS.length}: {STEPS[step]}
        </p>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {STEPS.map((label, idx) => (
          <div
            key={label}
            className={`p-2.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 ${
              idx === step
                ? 'border-[#4F46E5] bg-[#4F46E5]/10 text-[#4F46E5]'
                : idx < step
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-400'
            }`}
          >
            {idx < step ? <Check className="w-3.5 h-3.5 shrink-0" /> : <span>{idx + 1}.</span>}
            <span className="truncate">{label}</span>
          </div>
        ))}
      </div>

      {apiError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(() => saveJob(false))}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5"
      >
        {step === 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Job Title</label>
                <input {...register('title')} placeholder="Junior .NET Developer" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                {errors.title && <p className="text-xs text-[#DC2626]">{errors.title.message}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Department</label>
                <input {...register('department')} placeholder="Engineering" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Location</label>
                <input {...register('location')} placeholder="Ahmedabad" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                {errors.location && <p className="text-xs text-[#DC2626]">{errors.location.message}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Vacancies</label>
                <input type="number" min={1} {...register('numberOfVacancies', { valueAsNumber: true })} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
                {errors.numberOfVacancies && <p className="text-xs text-[#DC2626]">{errors.numberOfVacancies.message}</p>}
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Job Type</label>
                <select {...register('jobType')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                  <option value="FullTime">Full-time</option>
                  <option value="PartTime">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Work Mode</label>
                <select {...register('workMode')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                  <option value="OnSite">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Experience Level</label>
                <select {...register('experienceLevel')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                  <option value="Fresher">Fresher</option>
                  <option value="Junior">Junior</option>
                  <option value="MidLevel">Mid-Level</option>
                  <option value="Senior">Senior</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Application Deadline</label>
                <input type="date" {...register('applicationDeadline')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void handleGenerateJd()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 text-xs font-medium cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Generating...' : 'Generate Description with AI'}
              </button>
              {isEditing && (
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleExtractRequirements()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer disabled:opacity-60"
                >
                  Extract Requirements
                </button>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Job Description</label>
              <textarea rows={5} {...register('description')} placeholder="Describe the role and team..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              {errors.description && <p className="text-xs text-[#DC2626]">{errors.description.message}</p>}
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Responsibilities</label>
              <textarea rows={4} {...register('responsibilities')} placeholder="Key day-to-day responsibilities..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Qualifications</label>
              <textarea rows={3} {...register('qualifications')} placeholder="Required degree or background..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Min Experience (years)</label>
                <input type="number" min={0} {...register('minimumExperienceYears')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Max Experience (years)</label>
                <input type="number" min={0} {...register('maximumExperienceYears')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Min Salary (optional)</label>
                <input type="number" min={0} {...register('minimumSalary')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Max Salary (optional)</label>
                <input type="number" min={0} {...register('maximumSalary')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Currency</label>
                <input {...register('salaryCurrency')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Salary Period</label>
                <select {...register('salaryPeriod')} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
                  <option value="">Not specified</option>
                  <option value="Annual">Annual</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <label className="text-xs font-medium text-slate-700">Required &amp; Preferred Skills</label>
              <div className="flex flex-wrap gap-2">
                {skills.map((s, idx) => (
                  <span
                    key={`${s.skillName}-${idx}`}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
                      s.isRequired
                        ? 'bg-[#4F46E5]/10 text-[#4F46E5]'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {s.skillName} ({s.isRequired ? 'Required' : 'Preferred'})
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                      className="hover:text-[#DC2626] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  placeholder="Type or search skill..."
                  className="flex-1 min-w-48 px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
                <select
                  value={skillIsRequired ? 'required' : 'preferred'}
                  onChange={(e) => setSkillIsRequired(e.target.value === 'required')}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="required">Required</option>
                  <option value="preferred">Preferred</option>
                </select>
                {skillInput.trim() && (
                  <button
                    type="button"
                    onClick={() => addSkill({ skillName: skillInput.trim(), isRequired: skillIsRequired })}
                    className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium cursor-pointer"
                  >
                    Add
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {catalogSkills.slice(0, 10).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSkill({ skillId: s.id, skillName: s.name, isRequired: skillIsRequired })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#4F46E5] text-xs text-slate-600 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 text-sm text-slate-700">
            <h2 className="text-base font-semibold text-[#111827]">Review Job Summary</h2>
            <p><strong>Title:</strong> {values.title}</p>
            <p><strong>Location:</strong> {values.location} · {values.jobType} · {values.workMode}</p>
            <p><strong>Experience Level:</strong> {values.experienceLevel} · Vacancies: {values.numberOfVacancies}</p>
            <p><strong>Skills:</strong> {skills.length > 0 ? skills.map((s) => `${s.skillName} (${s.isRequired ? 'Req' : 'Pref'})`).join(', ') : 'None specified'}</p>
            <p className="text-slate-600 whitespace-pre-line">{values.description}</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Back
          </button>

          <div className="flex items-center gap-2.5">
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => void handleNext()}
                className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium cursor-pointer"
              >
                Next
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit(() => saveJob(true))}
                  className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Publishing...' : 'Publish Job'}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
