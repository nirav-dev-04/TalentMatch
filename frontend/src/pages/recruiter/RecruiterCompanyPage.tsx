import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AvatarUploadDialog } from '../../components/profile/AvatarUploadDialog';
import { UserAvatar } from '../../components/profile/UserAvatar';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { recruiterService } from '../../services/recruiterService';
import { useToast } from '../../components/ui/ToastContext';
import {
  PageHeader,
  SemanticStatusBadge,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';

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
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);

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
      showToast(
        company
          ? 'Company profile updated successfully.'
          : 'Company created with Pending verification status.',
        'success'
      );
      void queryClient.invalidateQueries({ queryKey: ['recruiter-company'] });
      void queryClient.invalidateQueries({ queryKey: ['recruiter-dashboard'] });
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to save company profile.'), 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl space-y-6">
        <PageHeader title="Company Profile" description="Manage your organization details." />
        <StatGridSkeleton />
      </div>
    );
  }

  const isOnboarding = !company && isError;
  const initials = (company?.name || 'CO')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={isOnboarding ? 'Company Onboarding' : 'Company Profile'}
        description={
          isOnboarding
            ? 'Set up your organization profile before creating and publishing job openings.'
            : 'Keep your company overview, contact details, and verification status up to date.'
        }
      />

      {/* Personal Recruiter Account Card (separate from Company Profile) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DDE7E1] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <UserAvatar name={user?.fullName} avatarUrl={user?.avatarUrl} size="lg" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075E46]">
              Personal Recruiter Account
            </p>
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              {user?.fullName || 'Recruiter'}
            </h2>
            <p className="text-xs text-[#64746C]">{user?.email}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAvatarDialogOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2 text-xs font-semibold text-[#172B24] transition-colors hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46]"
          >
            <Camera className="h-3.5 w-3.5" />
            {user?.hasCustomAvatar ? 'Change Photo' : 'Upload Photo'}
          </button>
          <Link
            to="/recruiter/settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#075E46] transition-colors hover:bg-[#E8F4EE]"
          >
            <Settings className="h-3.5 w-3.5" />
            Connected Accounts &amp; Security
          </Link>
        </div>
      </div>

      {/* Company Overview Banner (only avatar overlaps cover; title stays cleanly below) */}
      {company && (
        <div className="overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-sm">
          <div className="h-24 bg-gradient-to-r from-[#102C24] via-[#075E46] to-[#0D8A62]" />
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="-mt-10 h-20 w-20 rounded-2xl bg-[#E8F4EE] border-4 border-white shadow-md flex items-center justify-center text-2xl font-bold text-[#075E46] font-heading shrink-0 relative z-10">
                  {initials}
                </div>
                <div className="pt-2 sm:pt-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-xl font-bold text-[#172B24]">{company.name}</h2>
                    <SemanticStatusBadge status={company.verificationStatus} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64746C]">
                    <span className="font-medium text-[#172B24]">{company.industry}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#075E46]" /> {company.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-[#075E46]" /> {company.contactEmail}
                    </span>
                  </div>
                </div>
              </div>

              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-3.5 py-2 text-xs font-semibold text-[#075E46] hover:bg-[#E8F4EE] transition-colors self-start sm:self-end shrink-0"
                >
                  <Globe className="h-3.5 w-3.5" />
                  Visit Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Verification Status Explanation */}
      {company && (
        <div
          className={`rounded-2xl border p-4 sm:px-6 flex items-start gap-3 ${
            company.verificationStatus === 'Verified'
              ? 'border-[#0D8A62]/30 bg-[#E8F4EE]/60'
              : company.verificationStatus === 'Pending'
                ? 'border-amber-200 bg-amber-50/70'
                : 'border-red-200 bg-red-50/70'
          }`}
        >
          {company.verificationStatus === 'Verified' ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#075E46] mt-0.5" />
          ) : company.verificationStatus === 'Pending' ? (
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#D97706] mt-0.5" />
          ) : (
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#DC2626] mt-0.5" />
          )}
          <div className="space-y-1 text-xs">
            <p className="text-sm font-semibold text-[#172B24]">
              Verification Status: {company.verificationStatus}
            </p>
            <p className="text-[#64746C] leading-relaxed">
              {company.verificationStatus === 'Verified'
                ? 'Your organization is verified by a TalentMatch administrator. Published jobs appear in candidate search and receive applications.'
                : company.verificationStatus === 'Pending'
                  ? 'Administrative verification is required before your published jobs become visible to candidates. You can draft jobs while verification is pending.'
                  : company.verificationStatus === 'Suspended'
                    ? 'This company account is currently suspended. Job publication and new applications are restricted while existing recruitment history is preserved.'
                    : 'This company verification was rejected. Please review your details and contact platform support.'}
            </p>
          </div>
        </div>
      )}

      {/* Company Information Form */}
      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-[#DDE7E1] pb-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-heading text-base font-bold text-[#172B24]">
              Organization Details
            </h2>
            <p className="text-xs text-[#64746C]">
              Information shown to candidates on your job postings.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
              Company Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              placeholder="Acme Technologies Pvt Ltd"
              {...register('name')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
            {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
              Industry <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              placeholder="Software & IT Services"
              {...register('industry')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
            {errors.industry && <p className="mt-1 text-xs text-[#DC2626]">{errors.industry.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
              Location <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              placeholder="Bengaluru, Karnataka"
              {...register('location')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
            {errors.location && <p className="mt-1 text-xs text-[#DC2626]">{errors.location.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">
              Contact Email <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="email"
              placeholder="careers@company.com"
              {...register('contactEmail')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
            {errors.contactEmail && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.contactEmail.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Website</label>
            <input
              type="url"
              placeholder="https://company.com"
              {...register('website')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
            {errors.website && <p className="mt-1 text-xs text-[#DC2626]">{errors.website.message}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Company Size</label>
            <input
              type="text"
              placeholder="50-200 employees"
              {...register('companySize')}
              className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#172B24]">Description</label>
          <textarea
            rows={4}
            placeholder="Describe your company's mission, products, and engineering culture..."
            {...register('description')}
            className="w-full rounded-xl border border-[#DDE7E1] px-3.5 py-2.5 text-sm text-[#172B24] focus:border-[#075E46] focus:outline-none focus:ring-2 focus:ring-[#075E46]/20"
          />
        </div>

        <div className="flex justify-end border-t border-[#DDE7E1] pt-4">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#075E46] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0D8A62] disabled:opacity-60 cursor-pointer"
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {mutation.isPending
              ? 'Saving...'
              : isOnboarding
                ? 'Create Company Profile'
                : 'Save Company Profile'}
          </button>
        </div>
      </form>
      <AvatarUploadDialog
        open={avatarDialogOpen}
        onClose={() => setAvatarDialogOpen(false)}
      />
    </div>
  );
}
