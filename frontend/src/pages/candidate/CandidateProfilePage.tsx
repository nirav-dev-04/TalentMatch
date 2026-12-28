import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Award,
  Briefcase,
  Camera,
  Edit2,
  FileText,
  FolderGit2,
  GraduationCap,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AvatarUploadDialog } from '../../components/profile/AvatarUploadDialog';
import { UserAvatar } from '../../components/profile/UserAvatar';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { candidateService } from '../../services/candidateService';
import { useToast } from '../../components/ui/ToastContext';
import {
  ConfirmationDialog,
  ErrorState,
  PageHeader,
  ProgressRing,
  StatGridSkeleton,
} from '../../components/ui/EmeraldPrimitives';
import type {
  Certification,
  Education,
  Experience,
  JobType,
  Project,
} from '../../types/candidate';

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/.+/.test(v), 'Must be a valid http(s) URL.');

const profileSchema = z.object({
  phoneNumber: z.string().max(30),
  location: z.string().max(120),
  professionalHeadline: z.string().max(160),
  professionalSummary: z.string().max(2000),
  linkedInUrl: optionalUrl,
  gitHubUrl: optionalUrl,
  portfolioUrl: optionalUrl,
  preferredJobType: z.enum(['', 'FullTime', 'PartTime', 'Internship', 'Contract']),
  preferredWorkMode: z.enum(['', 'OnSite', 'Hybrid', 'Remote']),
  preferredLocation: z.string().max(120),
  experienceLevel: z.enum(['', 'Fresher', 'Junior', 'MidLevel', 'Senior']),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

type DeleteTarget =
  | { kind: 'education'; id: string; label: string }
  | { kind: 'experience'; id: string; label: string }
  | { kind: 'project'; id: string; label: string }
  | { kind: 'certification'; id: string; label: string };

export function CandidateProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [skillSearch, setSkillSearch] = useState('');
  const [eduModal, setEduModal] = useState<{ open: boolean; item?: Education }>({ open: false });
  const [expModal, setExpModal] = useState<{ open: boolean; item?: Experience }>({ open: false });
  const [projModal, setProjModal] = useState<{ open: boolean; item?: Project }>({ open: false });
  const [certModal, setCertModal] = useState<{ open: boolean; item?: Certification }>({ open: false });
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-profile'],
    queryFn: candidateService.getMyProfile,
  });

  const { data: catalogSkills = [] } = useQuery({
    queryKey: ['skills-catalog', skillSearch],
    queryFn: () => candidateService.searchSkills(skillSearch),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (profile) {
      reset({
        phoneNumber: profile.phoneNumber ?? '',
        location: profile.location ?? '',
        professionalHeadline: profile.professionalHeadline ?? '',
        professionalSummary: profile.professionalSummary ?? '',
        linkedInUrl: profile.linkedInUrl ?? '',
        gitHubUrl: profile.gitHubUrl ?? '',
        portfolioUrl: profile.portfolioUrl ?? '',
        preferredJobType: profile.preferredJobType ?? '',
        preferredWorkMode: profile.preferredWorkMode ?? '',
        preferredLocation: profile.preferredLocation ?? '',
        experienceLevel: profile.experienceLevel ?? '',
      });
    }
  }, [profile, reset]);

  const invalidateProfile = () => {
    void queryClient.invalidateQueries({ queryKey: ['candidate-profile'] });
  };

  const updateProfileMutation = useMutation({
    mutationFn: candidateService.updateMyProfile,
    onSuccess: () => {
      showToast('Profile updated successfully.', 'success');
      invalidateProfile();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to update profile.'), 'error');
    },
  });

  const addSkillMutation = useMutation({
    mutationFn: candidateService.addSkill,
    onSuccess: () => {
      setSkillSearch('');
      showToast('Skill added to your profile.', 'success');
      invalidateProfile();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to add skill.'), 'error');
    },
  });

  const removeSkillMutation = useMutation({
    mutationFn: candidateService.removeSkill,
    onSuccess: () => {
      showToast('Skill removed.', 'success');
      invalidateProfile();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to remove skill.'), 'error');
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (target: DeleteTarget) => {
      switch (target.kind) {
        case 'education':
          return candidateService.deleteEducation(target.id);
        case 'experience':
          return candidateService.deleteExperience(target.id);
        case 'project':
          return candidateService.deleteProject(target.id);
        case 'certification':
          return candidateService.deleteCertification(target.id);
      }
    },
    onSuccess: () => {
      setDeleteTarget(null);
      showToast('Entry deleted.', 'success');
      invalidateProfile();
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast(extractApiErrorMessage(err, 'Failed to delete item.'), 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Profile"
          description="Keep your professional details, skills, and experience up to date."
        />
        <StatGridSkeleton />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Profile"
          description="Keep your professional details, skills, and experience up to date."
        />
        <ErrorState
          message={extractApiErrorMessage(error, 'Could not retrieve your candidate profile.')}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const activeResume = profile.resumes.find((r) => r.isActive);
  const assignedSkillIds = new Set(profile.skills.map((s) => s.id));
  const availableSkills = catalogSkills.filter((s) => !assignedSkillIds.has(s.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Keep your professional details, skills, and experience up to date."
      />

      {/* Emerald Profile Cover Summary */}
      <div className="rounded-2xl border border-[#DDE7E1] bg-white shadow-sm overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#102C24] via-[#075E46] to-[#0D8A62]" />
        <div className="px-6 pb-6 -mt-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="relative shrink-0 self-start">
              <UserAvatar
                name={user?.fullName ?? profile.fullName}
                avatarUrl={user?.avatarUrl}
                size="profile"
                className="border-4 border-white shadow-md"
              />
              <button
                type="button"
                onClick={() => setAvatarDialogOpen(true)}
                aria-label="Update profile photo"
                title="Update profile photo"
                className="absolute bottom-1 right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#075E46] text-white shadow-sm transition-colors hover:bg-[#0D8A62]"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="pt-2 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-[#172B24] font-['Manrope']">
                  {profile.fullName}
                </h2>
                {user?.emailConfirmed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                    <ShieldCheck className="h-3 w-3" />
                    Verified Email
                  </span>
                )}
              </div>
              <p className="text-sm text-[#64746C]">
                {profile.professionalHeadline || 'Add a professional headline to stand out'}
                {profile.location ? ` · ${profile.location}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-end bg-[#F5F8F6] px-3.5 py-2 rounded-xl border border-[#DDE7E1]">
            <ProgressRing percentage={profile.completion.percentage} size={40} strokeWidth={4} />
            <div>
              <p className="text-xs font-semibold text-[#172B24]">Profile Strength</p>
              <p className="text-[11px] text-[#64746C]">
                {profile.completion.percentage === 100
                  ? 'All sections complete'
                  : `${profile.completion.missingSections.length} section(s) left`}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Section Jump Bar */}
      <nav
        aria-label="Profile sections"
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DDE7E1] bg-white px-4 py-2.5 text-xs"
      >
        <span className="font-semibold text-[#64746C] mr-1">Jump to:</span>
        {[
          { label: 'Personal & Preferences', id: 'profile-overview' },
          { label: `Skills (${profile.skills.length})`, id: 'profile-skills' },
          { label: `Experience (${profile.experiences.length})`, id: 'profile-experience' },
          { label: `Education (${profile.educations.length})`, id: 'profile-education' },
          { label: `Projects (${profile.projects.length})`, id: 'profile-projects' },
          { label: `Certifications (${profile.certifications.length})`, id: 'profile-certifications' },
        ].map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="rounded-lg border border-[#DDE7E1] bg-[#F5F8F6] px-2.5 py-1 font-medium text-[#172B24] transition-colors hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46]"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info, Summary, Links, Preferences */}
          <form
            id="profile-overview"
            onSubmit={handleSubmit((v) => updateProfileMutation.mutate(v))}
            className="scroll-mt-20 bg-white rounded-2xl border border-[#DDE7E1] shadow-sm p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-4">
              <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
                Personal &amp; Professional Details
              </h2>
              <button
                type="submit"
                disabled={isSubmitting || updateProfileMutation.isPending}
                className="px-4 py-2 rounded-xl bg-[#075E46] hover:bg-[#0D8A62] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Full Name">
                <input
                  type="text"
                  disabled
                  value={profile.fullName}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  disabled
                  value={profile.email}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-500"
                />
              </Field>
              <Field label="Phone Number" error={errors.phoneNumber?.message}>
                <input
                  type="text"
                  placeholder="+91 98765 43210"
                  {...register('phoneNumber')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
              <Field label="Current Location" error={errors.location?.message}>
                <input
                  type="text"
                  placeholder="Ahmedabad, Gujarat"
                  {...register('location')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
            </div>

            <Field label="Professional Headline" error={errors.professionalHeadline?.message}>
              <input
                type="text"
                placeholder="Junior .NET & React Developer"
                {...register('professionalHeadline')}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </Field>

            <Field label="Professional Summary" error={errors.professionalSummary?.message}>
              <textarea
                rows={4}
                placeholder="Summarize your technical strengths, projects, and career goals..."
                {...register('professionalSummary')}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="LinkedIn URL" error={errors.linkedInUrl?.message}>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/..."
                  {...register('linkedInUrl')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
              <Field label="GitHub URL" error={errors.gitHubUrl?.message}>
                <input
                  type="url"
                  placeholder="https://github.com/..."
                  {...register('gitHubUrl')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
              <Field label="Portfolio URL" error={errors.portfolioUrl?.message}>
                <input
                  type="url"
                  placeholder="https://yourportfolio.dev"
                  {...register('portfolioUrl')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Field label="Experience Level">
                <select
                  {...register('experienceLevel')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">Select</option>
                  <option value="Fresher">Fresher</option>
                  <option value="Junior">Junior</option>
                  <option value="MidLevel">Mid-Level</option>
                  <option value="Senior">Senior</option>
                </select>
              </Field>
              <Field label="Preferred Job Type">
                <select
                  {...register('preferredJobType')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">Select</option>
                  <option value="FullTime">Full-time</option>
                  <option value="PartTime">Part-time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </Field>
              <Field label="Preferred Work Mode">
                <select
                  {...register('preferredWorkMode')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="">Select</option>
                  <option value="OnSite">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </Field>
              <Field label="Preferred Location">
                <input
                  type="text"
                  placeholder="Gandhinagar / Remote"
                  {...register('preferredLocation')}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300"
                />
              </Field>
            </div>
          </form>

          {/* Technical Skills */}
          <div id="profile-skills" className="scroll-mt-20 bg-white rounded-2xl border border-[#DDE7E1] shadow-sm p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">Technical Skills</h2>

            <div className="flex flex-wrap gap-2">
              {profile.skills.length === 0 ? (
                <p className="text-sm text-[#64746C]">No skills added yet.</p>
              ) : (
                profile.skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D8A62]/25 bg-[#E8F4EE] px-2.5 py-1 text-xs font-medium text-[#075E46]"
                  >
                    {skill.name}
                    <button
                      type="button"
                      onClick={() => removeSkillMutation.mutate(skill.id)}
                      className="text-[#075E46]/70 hover:text-[#DC2626] cursor-pointer"
                      aria-label={`Remove ${skill.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={skillSearch}
                onChange={(e) => setSkillSearch(e.target.value)}
                placeholder="Search or type a skill (e.g., C#, React, Docker)..."
                className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-[#DDE7E1] text-[#172B24] focus:outline-none focus:border-[#075E46]"
              />
              {skillSearch.trim() && (
                <button
                  type="button"
                  disabled={addSkillMutation.isPending}
                  onClick={() => addSkillMutation.mutate({ skillName: skillSearch.trim() })}
                  className="px-4 py-2 rounded-xl bg-[#075E46] text-white text-sm font-medium hover:bg-[#0D8A62] transition-colors cursor-pointer"
                >
                  Add
                </button>
              )}
            </div>

            {availableSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableSkills.slice(0, 12).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addSkillMutation.mutate({ skillId: s.id })}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#DDE7E1] bg-[#F5F8F6] hover:border-[#075E46] hover:bg-[#E8F4EE] hover:text-[#075E46] text-xs text-[#64746C] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {s.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Education */}
          <div id="profile-education" className="scroll-mt-20">
            <SectionCard
            title="Education"
            icon={GraduationCap}
            onAdd={() => setEduModal({ open: true })}
            emptyText="No education entries added."
            isEmpty={profile.educations.length === 0}
          >
            {profile.educations.map((edu) => (
              <ItemRow
                key={edu.id}
                title={`${edu.degree} in ${edu.fieldOfStudy}`}
                subtitle={edu.institution}
                meta={`${edu.startDate} — ${edu.isCurrentlyStudying ? 'Present' : edu.endDate ?? ''}${edu.grade ? ` · Grade: ${edu.grade}` : ''}`}
                description={edu.description}
                onEdit={() => setEduModal({ open: true, item: edu })}
                onDelete={() =>
                  setDeleteTarget({ kind: 'education', id: edu.id, label: `${edu.degree} at ${edu.institution}` })
                }
              />
            ))}
            </SectionCard>
          </div>

          {/* Work Experience */}
          <div id="profile-experience" className="scroll-mt-20">
            <SectionCard
            title="Work Experience"
            icon={Briefcase}
            onAdd={() => setExpModal({ open: true })}
            emptyText="No work experience added yet. Freshers can also add projects below."
            isEmpty={profile.experiences.length === 0}
          >
            {profile.experiences.map((exp) => (
              <ItemRow
                key={exp.id}
                title={`${exp.jobTitle} (${exp.employmentType})`}
                subtitle={`${exp.companyName}${exp.location ? ` · ${exp.location}` : ''}`}
                meta={`${exp.startDate} — ${exp.isCurrentlyWorking ? 'Present' : exp.endDate ?? ''}`}
                description={exp.description}
                onEdit={() => setExpModal({ open: true, item: exp })}
                onDelete={() =>
                  setDeleteTarget({ kind: 'experience', id: exp.id, label: `${exp.jobTitle} at ${exp.companyName}` })
                }
              />
            ))}
            </SectionCard>
          </div>

          {/* Projects */}
          <div id="profile-projects" className="scroll-mt-20">
            <SectionCard
            title="Projects"
            icon={FolderGit2}
            onAdd={() => setProjModal({ open: true })}
            emptyText="No projects added yet."
            isEmpty={profile.projects.length === 0}
          >
            {profile.projects.map((proj) => (
              <ItemRow
                key={proj.id}
                title={proj.title}
                subtitle={proj.technologies ?? undefined}
                meta={
                  proj.startDate
                    ? `${proj.startDate}${proj.endDate ? ` — ${proj.endDate}` : ''}`
                    : undefined
                }
                description={proj.description}
                onEdit={() => setProjModal({ open: true, item: proj })}
                onDelete={() =>
                  setDeleteTarget({ kind: 'project', id: proj.id, label: proj.title })
                }
              />
            ))}
            </SectionCard>
          </div>

          {/* Certifications */}
          <div id="profile-certifications" className="scroll-mt-20">
            <SectionCard
            title="Certifications"
            icon={Award}
            onAdd={() => setCertModal({ open: true })}
            emptyText="No certifications added yet."
            isEmpty={profile.certifications.length === 0}
          >
            {profile.certifications.map((cert) => (
              <ItemRow
                key={cert.id}
                title={cert.name}
                subtitle={cert.issuingOrganization}
                meta={cert.issueDate ? `Issued ${cert.issueDate}` : undefined}
                onEdit={() => setCertModal({ open: true, item: cert })}
                onDelete={() =>
                  setDeleteTarget({ kind: 'certification', id: cert.id, label: cert.name })
                }
              />
            ))}
            </SectionCard>
          </div>
        </div>

        {/* Secondary Right Column */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">Profile Completion</h2>
              <span className="text-sm font-bold text-[#075E46]">{profile.completion.percentage}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E8F4EE] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#075E46] transition-all"
                style={{ width: `${profile.completion.percentage}%` }}
              />
            </div>
            {profile.completion.missingSections.length > 0 && (
              <ul className="space-y-1.5 text-xs text-[#64746C]">
                {profile.completion.missingSections.map((m) => (
                  <li key={m} className="flex items-center gap-1.5 text-amber-700">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Missing: {m}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-sm p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#075E46]" />
              <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">Active Resume</h2>
            </div>
            {activeResume ? (
              <div className="text-sm space-y-1 rounded-xl bg-[#F5F8F6] p-3 border border-[#DDE7E1]">
                <p className="font-medium text-[#172B24] truncate">{activeResume.originalFileName}</p>
                <p className="text-xs text-[#64746C]">
                  {(activeResume.fileSize / 1024).toFixed(1)} KB · AI: {activeResume.parsingStatus}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#64746C]">No active resume uploaded.</p>
            )}
            <Link
              to="/candidate/resumes"
              className="block text-center w-full py-2.5 px-3 rounded-xl border border-[#DDE7E1] bg-white hover:bg-[#E8F4EE] hover:border-[#075E46]/30 hover:text-[#075E46] text-sm font-medium text-[#172B24] transition-colors"
            >
              Manage Resumes
            </Link>
          </div>
        </div>
      </div>

      {eduModal.open && (
        <EducationModal
          initial={eduModal.item}
          onClose={() => setEduModal({ open: false })}
          onSaved={() => {
            setEduModal({ open: false });
            invalidateProfile();
          }}
        />
      )}

      {expModal.open && (
        <ExperienceModal
          initial={expModal.item}
          onClose={() => setExpModal({ open: false })}
          onSaved={() => {
            setExpModal({ open: false });
            invalidateProfile();
          }}
        />
      )}

      {projModal.open && (
        <ProjectModal
          initial={projModal.item}
          onClose={() => setProjModal({ open: false })}
          onSaved={() => {
            setProjModal({ open: false });
            invalidateProfile();
          }}
        />
      )}

      {certModal.open && (
        <CertificationModal
          initial={certModal.item}
          onClose={() => setCertModal({ open: false })}
          onSaved={() => {
            setCertModal({ open: false });
            invalidateProfile();
          }}
        />
      )}

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Confirm Delete"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.label}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        isPending={deleteItemMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteItemMutation.mutate(deleteTarget);
        }}
      />
      <AvatarUploadDialog
        open={avatarDialogOpen}
        onClose={() => setAvatarDialogOpen(false)}
      />
    </div>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="text-xs text-[#DC2626]">{error}</p>}
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  onAdd,
  isEmpty,
  emptyText,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  onAdd: () => void;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-[#E8F4EE] text-[#075E46] flex items-center justify-center">
            <Icon className="w-4 h-4" />
          </div>
          <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">{title}</h2>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#075E46]/30 bg-[#E8F4EE]/60 hover:bg-[#075E46] text-[#075E46] hover:text-white text-xs font-medium transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </div>
      {isEmpty ? <p className="text-sm text-[#64746C]">{emptyText}</p> : <div className="space-y-3">{children}</div>}
    </div>
  );
}

function ItemRow({
  title,
  subtitle,
  meta,
  description,
  onEdit,
  onDelete,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  description?: string | null;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="p-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6]/40 hover:bg-[#F5F8F6] transition-colors flex items-start justify-between gap-4">
      <div className="space-y-1 min-w-0">
        <p className="text-sm font-semibold text-[#172B24] font-['Manrope']">{title}</p>
        {subtitle && <p className="text-xs text-[#172B24]/80 font-medium">{subtitle}</p>}
        {meta && <p className="text-xs text-[#64746C]">{meta}</p>}
        {description && <p className="text-xs text-[#64746C] pt-1 leading-relaxed">{description}</p>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          className="p-1.5 rounded-lg text-[#64746C] hover:bg-[#E8F4EE] hover:text-[#075E46] transition-colors cursor-pointer"
          aria-label="Edit"
        >
          <Edit2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 rounded-lg text-[#64746C] hover:bg-red-50 hover:text-[#DC2626] transition-colors cursor-pointer"
          aria-label="Delete"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function EducationModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Education;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [institution, setInstitution] = useState(initial?.institution ?? '');
  const [degree, setDegree] = useState(initial?.degree ?? '');
  const [fieldOfStudy, setFieldOfStudy] = useState(initial?.fieldOfStudy ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [isCurrentlyStudying, setIsCurrentlyStudying] = useState(initial?.isCurrentlyStudying ?? false);
  const [grade, setGrade] = useState(initial?.grade ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        institution,
        degree,
        fieldOfStudy,
        startDate,
        endDate: isCurrentlyStudying ? null : endDate || null,
        isCurrentlyStudying,
        grade: grade || null,
        description: null,
      };
      if (initial) {
        await candidateService.updateEducation(initial.id, payload);
      } else {
        await candidateService.addEducation(payload);
      }
      onSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save education.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={initial ? 'Edit Education' : 'Add Education'} onClose={onClose} error={error}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Institution">
          <input required value={institution} onChange={(e) => setInstitution(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Degree">
            <input required value={degree} onChange={(e) => setDegree(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="Field of Study">
            <input required value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start Date">
            <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="End Date">
            <input type="date" disabled={isCurrentlyStudying} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-100" />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={isCurrentlyStudying} onChange={(e) => setIsCurrentlyStudying(e.target.checked)} />
          Currently studying here
        </label>
        <Field label="Grade / CGPA (optional)">
          <input value={grade} onChange={(e) => setGrade(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <ModalActions saving={saving} onClose={onClose} />
      </form>
    </ModalShell>
  );
}

function ExperienceModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Experience;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [companyName, setCompanyName] = useState(initial?.companyName ?? '');
  const [jobTitle, setJobTitle] = useState(initial?.jobTitle ?? '');
  const [employmentType, setEmploymentType] = useState<JobType>(initial?.employmentType ?? 'FullTime');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? '');
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const [isCurrentlyWorking, setIsCurrentlyWorking] = useState(initial?.isCurrentlyWorking ?? false);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        companyName,
        jobTitle,
        employmentType,
        location: location || null,
        startDate,
        endDate: isCurrentlyWorking ? null : endDate || null,
        isCurrentlyWorking,
        description: description || null,
      };
      if (initial) {
        await candidateService.updateExperience(initial.id, payload);
      } else {
        await candidateService.addExperience(payload);
      }
      onSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save experience.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={initial ? 'Edit Experience' : 'Add Experience'} onClose={onClose} error={error}>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company Name">
            <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="Job Title">
            <input required value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Employment Type">
            <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as JobType)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white">
              <option value="FullTime">Full-time</option>
              <option value="PartTime">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </Field>
          <Field label="Location">
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start Date">
            <input required type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="End Date">
            <input type="date" disabled={isCurrentlyWorking} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 disabled:bg-slate-100" />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={isCurrentlyWorking} onChange={(e) => setIsCurrentlyWorking(e.target.checked)} />
          Currently working here
        </label>
        <Field label="Description">
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <ModalActions saving={saving} onClose={onClose} />
      </form>
    </ModalShell>
  );
}

function ProjectModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Project;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [technologies, setTechnologies] = useState(initial?.technologies ?? '');
  const [gitHubUrl, setGitHubUrl] = useState(initial?.gitHubUrl ?? '');
  const [liveUrl, setLiveUrl] = useState(initial?.liveUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title,
        description,
        technologies: technologies || null,
        gitHubUrl: gitHubUrl || null,
        liveUrl: liveUrl || null,
        startDate: null,
        endDate: null,
      };
      if (initial) {
        await candidateService.updateProject(initial.id, payload);
      } else {
        await candidateService.addProject(payload);
      }
      onSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={initial ? 'Edit Project' : 'Add Project'} onClose={onClose} error={error}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Project Title">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <Field label="Technologies">
          <input value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="ASP.NET Core, PostgreSQL, React" className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <Field label="Description">
          <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="GitHub URL">
            <input type="url" value={gitHubUrl} onChange={(e) => setGitHubUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="Live URL">
            <input type="url" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
        </div>
        <ModalActions saving={saving} onClose={onClose} />
      </form>
    </ModalShell>
  );
}

function CertificationModal({
  initial,
  onClose,
  onSaved,
}: {
  initial?: Certification;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [issuingOrganization, setIssuingOrganization] = useState(initial?.issuingOrganization ?? '');
  const [issueDate, setIssueDate] = useState(initial?.issueDate ?? '');
  const [credentialUrl, setCredentialUrl] = useState(initial?.credentialUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        issuingOrganization,
        issueDate: issueDate || null,
        expiryDate: null,
        credentialId: null,
        credentialUrl: credentialUrl || null,
      };
      if (initial) {
        await candidateService.updateCertification(initial.id, payload);
      } else {
        await candidateService.addCertification(payload);
      }
      onSaved();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to save certification.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={initial ? 'Edit Certification' : 'Add Certification'} onClose={onClose} error={error}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Certification Name">
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <Field label="Issuing Organization">
          <input required value={issuingOrganization} onChange={(e) => setIssuingOrganization(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Issue Date">
            <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
          <Field label="Credential URL">
            <input type="url" value={credentialUrl} onChange={(e) => setCredentialUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300" />
          </Field>
        </div>
        <ModalActions saving={saving} onClose={onClose} />
      </form>
    </ModalShell>
  );
}

function ModalShell({
  title,
  error,
  onClose,
  children,
}: {
  title: string;
  error: string | null;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-[#102C24]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-xl max-w-lg w-full p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#DDE7E1] pb-3">
          <h3 className="text-base font-semibold text-[#172B24] font-['Manrope']">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64746C] hover:text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#DC2626]">{error}</div>
        )}
        {children}
      </div>
    </div>
  );
}

function ModalActions({ saving, onClose }: { saving: boolean; onClose: () => void }) {
  return (
    <div className="flex justify-end gap-2.5 pt-2 border-t border-[#DDE7E1]">
      <button
        type="button"
        onClick={onClose}
        className="px-4 py-2 rounded-xl border border-[#DDE7E1] text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={saving}
        className="px-4 py-2 rounded-xl bg-[#075E46] text-white text-sm font-medium hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}
