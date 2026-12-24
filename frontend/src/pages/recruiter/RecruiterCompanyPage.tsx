import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, CheckCircle2, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';

const companySchema = z.object({
  name: z.string().trim().min(2, 'Company name is required.').max(160),
  industry: z.string().trim().min(2, 'Industry is required.').max(100),
  location: z.string().trim().min(2, 'Location is required.').max(120),
  contactEmail: z.string().trim().email('Valid contact email is required.'),
  website: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Website must be a valid http(s) URL.'),
  companySize: z.string().max(60),
  description: z.string().max(2000),
});

type CompanyFormValues = z.infer<typeof companySchema>;

export function RecruiterCompanyPage() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data: company, isLoading, isError } = useQuery({
    queryKey: ['recruiter-company'],
    queryFn: recruiterService.getMyCompany,
    retry: false,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: '',
      industry: '',
      location: '',
      contactEmail: '',
      website: '',
      companySize: '',
      description: '',
    },
  });

  useEffect(() => {
    if (company) {
      reset({
        name: company.name,
        industry: company.industry,
        location: company.location,
        contactEmail: company.contactEmail,
        website: company.website ?? '',
        companySize: company.companySize ?? '',
        description: company.description ?? '',
      });
    }
  }, [company, reset]);

  const mutation = useMutation({
    mutationFn: (values: CompanyFormValues) =>
      company
        ? recruiterService.updateMyCompany(values)
        : recruiterService.createCompany(values),
    onSuccess: () => {
      setFeedback({
        type: 'success',
        message: company ? 'Company profile updated.' : 'Company created with Pending verification status.',
      });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-company'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Failed to save company.') });
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  const isOnboarding = !company && isError;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827]">
            {isOnboarding ? 'Company Onboarding' : 'Company Profile'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isOnboarding
              ? 'Register your company to start creating job postings.'
              : 'Manage your company details and view verification status.'}
          </p>
        </div>

        {company && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-medium ${
              company.verificationStatus === 'Verified'
                ? 'bg-emerald-100 text-emerald-800'
                : company.verificationStatus === 'Pending'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {company.verificationStatus}
          </span>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-sm flex items-start gap-2.5 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-[#DC2626]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit((v) => mutation.mutate(v))}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Company Name</label>
            <input {...register('name')} placeholder="TechNova Solutions" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            {errors.name && <p className="text-xs text-[#DC2626]">{errors.name.message}</p>}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Industry</label>
            <input {...register('industry')} placeholder="Information Technology" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            {errors.industry && <p className="text-xs text-[#DC2626]">{errors.industry.message}</p>}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Location</label>
            <input {...register('location')} placeholder="Ahmedabad, Gujarat" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            {errors.location && <p className="text-xs text-[#DC2626]">{errors.location.message}</p>}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Contact Email</label>
            <input type="email" {...register('contactEmail')} placeholder="hr@technova.example" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            {errors.contactEmail && <p className="text-xs text-[#DC2626]">{errors.contactEmail.message}</p>}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Website</label>
            <input type="url" {...register('website')} placeholder="https://technova.example" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
            {errors.website && <p className="text-xs text-[#DC2626]">{errors.website.message}</p>}
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Company Size</label>
            <input {...register('companySize')} placeholder="51-200 employees" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-700">Description</label>
          <textarea rows={4} {...register('description')} placeholder="Tell candidates about your company..." className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
          >
            <Building2 className="w-4 h-4" />
            {mutation.isPending ? 'Saving...' : company ? 'Update Company' : 'Create Company'}
          </button>
        </div>
      </form>
    </div>
  );
}
