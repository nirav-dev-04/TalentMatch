import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { candidateService } from '../../services/candidateService';
import { aiService } from '../../services/aiService';
import type { Resume } from '../../types/candidate';
import type { ParsedResumeData } from '../../types/ai';
import { extractApiErrorMessage } from '../../services/api';
import { useToast } from '../../components/ui/ToastContext';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
  SkillTag,
} from '../../components/ui/EmeraldPrimitives';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getParsingTone(status: string): string {
  return status;
}

export function CandidateResumesPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null);
  const [reviewResumeId, setReviewResumeId] = useState<string | null>(null);
  const [editedData, setEditedData] = useState<ParsedResumeData | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [acceptSummary, setAcceptSummary] = useState(true);
  const [acceptSkills, setAcceptSkills] = useState(true);
  const [acceptEducation, setAcceptEducation] = useState(true);
  const [acceptExperiences, setAcceptExperiences] = useState(true);
  const [acceptProjects, setAcceptProjects] = useState(true);
  const [acceptCertifications, setAcceptCertifications] = useState(true);
  const [loadingReviewId, setLoadingReviewId] = useState<string | null>(null);

  const {
    data: resumes = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['candidate-resumes'],
    queryFn: candidateService.getMyResumes,
    refetchInterval: (query) => {
      const data = query.state.data as Resume[] | undefined;
      return data?.some((r) => r.parsingStatus === 'Processing' || r.parsingStatus === 'Pending')
        ? 4000
        : false;
    },
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['candidate-resumes'] });
    queryClient.invalidateQueries({ queryKey: ['candidate-profile'] });
    queryClient.invalidateQueries({ queryKey: ['candidate-completion'] });
    queryClient.invalidateQueries({ queryKey: ['candidate-dashboard'] });
  };

  const uploadMutation = useMutation({
    mutationFn: candidateService.uploadResume,
    onSuccess: (uploaded) => {
      showToast(`"${uploaded.originalFileName}" uploaded and set as your active resume.`, 'success');
      invalidateAll();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to upload resume.'), 'error');
    },
  });

  const activateMutation = useMutation({
    mutationFn: candidateService.activateResume,
    onSuccess: (activated) => {
      showToast(`"${activated.originalFileName}" is now your active resume.`, 'success');
      invalidateAll();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to activate resume.'), 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: candidateService.deleteResume,
    onSuccess: () => {
      setDeleteTarget(null);
      showToast('Resume deleted successfully.', 'success');
      invalidateAll();
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast(extractApiErrorMessage(err, 'Failed to delete resume.'), 'error');
    },
  });

  const parseMutation = useMutation({
    mutationFn: (resumeId: string) => aiService.parseResume(resumeId, true),
    onSuccess: () => {
      showToast('Resume queued for AI parsing. We will update the status automatically.', 'success');
      invalidateAll();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'AI resume parsing is currently unavailable.'), 'error');
    },
  });

  const approveMutation = useMutation({
    mutationFn: () =>
      aiService.approveParsedData(reviewResumeId!, {
        acceptSummary,
        acceptSkills,
        acceptEducation,
        acceptExperiences,
        acceptProjects,
        acceptCertifications,
        editedData: {
          ...editedData!,
          skills: skillsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      }),
    onSuccess: () => {
      setReviewResumeId(null);
      setEditedData(null);
      showToast('Approved resume data saved to your profile.', 'success');
      invalidateAll();
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Failed to save parsed data.'), 'error');
    },
  });

  const openReviewModal = async (resumeId: string) => {
    setLoadingReviewId(resumeId);
    try {
      const result = await aiService.getParseResult(resumeId);
      setEditedData(result.extractedData);
      setSkillsText(result.extractedData.skills.join(', '));
      setReviewResumeId(resumeId);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'No parsed data available yet.'), 'error');
    } finally {
      setLoadingReviewId(null);
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Only PDF (.pdf) files are accepted.', 'error');
      return;
    }

    if (file.size === 0) {
      showToast('Selected file is empty.', 'error');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      showToast('Resume file size cannot exceed 5 MB.', 'error');
      return;
    }

    uploadMutation.mutate(file);
  };

  const handleDownloadOrPreview = async (resume: Resume, mode: 'download' | 'preview') => {
    try {
      const blob = await candidateService.fetchResumeBlob(resume.id, mode);
      const url = URL.createObjectURL(blob);
      if (mode === 'preview') {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = resume.originalFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Unable to access resume file.'), 'error');
    }
  };

  const parsedSkillPreview = skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Resumes"
        description="Upload PDF versions of your resume (max 5 MB). Only one resume can be active at a time for applications and AI matching."
      />

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-all cursor-pointer bg-white ${
          isDragging
            ? 'border-[#075E46] bg-[#E8F4EE]/60'
            : 'border-[#DDE7E1] hover:border-[#0D8A62] hover:bg-[#F5F8F6]/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <div className="h-12 w-12 rounded-2xl bg-[#E8F4EE] text-[#075E46] flex items-center justify-center mx-auto mb-3 border border-[#075E46]/15">
          {uploadMutation.isPending ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>
        <p className="text-sm font-semibold text-[#172B24] font-['Manrope']">
          {uploadMutation.isPending
            ? 'Uploading your resume securely...'
            : 'Drag and drop your PDF resume here, or click to browse'}
        </p>
        <p className="text-xs text-[#64746C] mt-1">
          PDF format only · Maximum file size 5 MB · Stored privately
        </p>
      </div>

      {/* Resumes List */}
      <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DDE7E1] flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#172B24] font-['Manrope']">
              Uploaded Resumes
            </h2>
            <p className="text-xs text-[#64746C] mt-0.5">
              {resumes.length} {resumes.length === 1 ? 'version' : 'versions'} stored
            </p>
          </div>
          {resumes.some((r) => r.parsingStatus === 'Processing' || r.parsingStatus === 'Pending') && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#075E46] bg-[#E8F4EE] px-2.5 py-1 rounded-full">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Auto-refreshing status
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="p-6">
            <CardListSkeleton count={2} />
          </div>
        ) : isError ? (
          <div className="p-6">
            <ErrorState
              message={extractApiErrorMessage(error, 'Could not fetch your uploaded resumes.')}
              onRetry={() => refetch()}
            />
          </div>
        ) : resumes.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileText}
              title="No resumes uploaded yet"
              description="Upload a PDF resume above to apply for jobs and unlock AI-powered skill extraction."
            />
          </div>
        ) : (
          <ul className="divide-y divide-[#DDE7E1]">
            {resumes.map((resume) => {
              const isParsing =
                resume.parsingStatus === 'Processing' || resume.parsingStatus === 'Pending';
              const isFailed = resume.parsingStatus === 'Failed';
              const isCompleted = resume.parsingStatus === 'Completed';

              return (
                <li key={resume.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 border ${
                          resume.isActive
                            ? 'bg-[#E8F4EE] text-[#075E46] border-[#075E46]/20'
                            : 'bg-[#F5F8F6] text-[#64746C] border-[#DDE7E1]'
                        }`}
                      >
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#172B24] truncate font-['Manrope']">
                            {resume.originalFileName}
                          </p>
                          {resume.isActive && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#075E46] text-white">
                              <Star className="w-3 h-3 fill-current" /> Active
                            </span>
                          )}
                          <SemanticStatusBadge status={getParsingTone(resume.parsingStatus)} />
                        </div>
                        <p className="text-xs text-[#64746C]">
                          {formatBytes(resume.fileSize)} · Uploaded{' '}
                          {new Date(resume.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadOrPreview(resume, 'preview')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDE7E1] bg-white text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6] transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#64746C]" />
                        Preview
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadOrPreview(resume, 'download')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DDE7E1] bg-white text-xs font-medium text-[#172B24] hover:bg-[#F5F8F6] transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#64746C]" />
                        Download
                      </button>

                      {!resume.isActive && (
                        <button
                          type="button"
                          disabled={activateMutation.isPending}
                          onClick={() => activateMutation.mutate(resume.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#075E46]/30 bg-[#E8F4EE] text-xs font-medium text-[#075E46] hover:bg-[#075E46] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Set Active
                        </button>
                      )}

                      {isCompleted ? (
                        <button
                          type="button"
                          disabled={loadingReviewId === resume.id}
                          onClick={() => openReviewModal(resume.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#075E46] text-white text-xs font-medium hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {loadingReviewId === resume.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Review Extracted Data
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={parseMutation.isPending || isParsing}
                          onClick={() => parseMutation.mutate(resume.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#075E46] text-white text-xs font-medium hover:bg-[#0D8A62] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {isParsing ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isFailed ? (
                            <RefreshCw className="w-3.5 h-3.5" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {isParsing
                            ? 'AI Scanning...'
                            : isFailed
                              ? 'Retry AI Parse'
                              : 'Parse with AI'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(resume)}
                        aria-label={`Delete ${resume.originalFileName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50/50 text-xs font-medium text-[#DC2626] hover:bg-red-100/70 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Indeterminate AI Scanning Progress Banner */}
                  {isParsing && (
                    <div className="rounded-xl border border-[#075E46]/20 bg-[#E8F4EE]/50 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#075E46] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          {resume.parsingStatus === 'Pending'
                            ? 'Queued for AI extraction...'
                            : 'Extracting skills, education & experience...'}
                        </span>
                        <span className="text-[#64746C]">
                          Checking automatically
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#DDE7E1] overflow-hidden relative">
                        {shouldReduceMotion ? (
                          <div className="h-full w-1/2 rounded-full bg-[#075E46]" />
                        ) : (
                          <motion.div
                            className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#075E46] to-[#0D8A62]"
                            animate={{ x: ['-100%', '300%'] }}
                            transition={{
                              repeat: Infinity,
                              duration: 1.6,
                              ease: 'easeInOut',
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {isFailed && (
                    <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-[#DC2626] flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        AI parsing could not complete. If the AI provider was temporarily busy, retry in a moment or edit your profile manually.
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        title="Delete Resume"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.originalFileName}"? Resumes linked to submitted applications cannot be deleted.`
            : ''
        }
        confirmLabel="Delete Resume"
        variant="danger"
        isPending={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />

      {/* AI Extracted Data Review Modal */}
      {reviewResumeId && editedData && (
        <div
          className="fixed inset-0 z-50 bg-[#102C24]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-ai-title"
        >
          <div className="bg-white rounded-2xl border border-[#DDE7E1] shadow-xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#DDE7E1] pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075E46] bg-[#E8F4EE] px-2.5 py-0.5 rounded-full mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Extraction Review
                </div>
                <h3
                  id="review-ai-title"
                  className="text-lg font-semibold text-[#172B24] font-['Manrope']"
                >
                  Review Extracted Resume Data
                </h3>
                <p className="text-xs text-[#64746C] mt-1">
                  Select which extracted sections to merge into your profile. Existing verified entries will not be overwritten.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReviewResumeId(null);
                  setEditedData(null);
                }}
                aria-label="Close review modal"
                className="p-1.5 rounded-lg text-[#64746C] hover:text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              {/* Summary */}
              <div className="rounded-xl border border-[#DDE7E1] p-4 space-y-2.5 bg-[#F5F8F6]/50">
                <label className="flex items-center gap-2 font-semibold text-xs text-[#172B24] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptSummary}
                    onChange={(e) => setAcceptSummary(e.target.checked)}
                    className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                  />
                  Accept Professional Summary
                </label>
                <textarea
                  rows={3}
                  value={editedData.professionalSummary ?? ''}
                  onChange={(e) =>
                    setEditedData({ ...editedData, professionalSummary: e.target.value })
                  }
                  disabled={!acceptSummary}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#DDE7E1] bg-white text-[#172B24] focus:outline-none focus:border-[#075E46] disabled:opacity-60"
                />
              </div>

              {/* Skills */}
              <div className="rounded-xl border border-[#DDE7E1] p-4 space-y-2.5 bg-[#F5F8F6]/50">
                <label className="flex items-center gap-2 font-semibold text-xs text-[#172B24] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptSkills}
                    onChange={(e) => setAcceptSkills(e.target.checked)}
                    className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                  />
                  Accept Extracted Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  disabled={!acceptSkills}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#DDE7E1] bg-white text-[#172B24] focus:outline-none focus:border-[#075E46] disabled:opacity-60"
                />
                {parsedSkillPreview.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {parsedSkillPreview.slice(0, 14).map((skill, idx) => (
                      <SkillTag key={`${skill}-${idx}`} label={skill} variant="matched" />
                    ))}
                    {parsedSkillPreview.length > 14 && (
                      <span className="text-xs text-[#64746C] self-center">
                        +{parsedSkillPreview.length - 14} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Structured Sections */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center justify-between rounded-xl border border-[#DDE7E1] p-3 text-xs cursor-pointer hover:bg-[#F5F8F6] transition-colors">
                  <span className="flex items-center gap-2 font-medium text-[#172B24]">
                    <input
                      type="checkbox"
                      checked={acceptEducation}
                      onChange={(e) => setAcceptEducation(e.target.checked)}
                      className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                    />
                    Education
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E8F4EE] text-[#075E46] font-semibold">
                    {editedData.education.length}
                  </span>
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#DDE7E1] p-3 text-xs cursor-pointer hover:bg-[#F5F8F6] transition-colors">
                  <span className="flex items-center gap-2 font-medium text-[#172B24]">
                    <input
                      type="checkbox"
                      checked={acceptExperiences}
                      onChange={(e) => setAcceptExperiences(e.target.checked)}
                      className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                    />
                    Work Experiences
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E8F4EE] text-[#075E46] font-semibold">
                    {editedData.experiences.length}
                  </span>
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#DDE7E1] p-3 text-xs cursor-pointer hover:bg-[#F5F8F6] transition-colors">
                  <span className="flex items-center gap-2 font-medium text-[#172B24]">
                    <input
                      type="checkbox"
                      checked={acceptProjects}
                      onChange={(e) => setAcceptProjects(e.target.checked)}
                      className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                    />
                    Projects
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E8F4EE] text-[#075E46] font-semibold">
                    {editedData.projects.length}
                  </span>
                </label>

                <label className="flex items-center justify-between rounded-xl border border-[#DDE7E1] p-3 text-xs cursor-pointer hover:bg-[#F5F8F6] transition-colors">
                  <span className="flex items-center gap-2 font-medium text-[#172B24]">
                    <input
                      type="checkbox"
                      checked={acceptCertifications}
                      onChange={(e) => setAcceptCertifications(e.target.checked)}
                      className="rounded border-[#DDE7E1] text-[#075E46] focus:ring-[#075E46]"
                    />
                    Certifications
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#E8F4EE] text-[#075E46] font-semibold">
                    {editedData.certifications.length}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#DDE7E1]">
              <button
                type="button"
                onClick={() => {
                  setReviewResumeId(null);
                  setEditedData(null);
                }}
                className="px-4 py-2 rounded-xl border border-[#DDE7E1] text-sm font-medium text-[#172B24] hover:bg-[#F5F8F6] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#075E46] text-white text-sm font-medium hover:bg-[#0D8A62] cursor-pointer disabled:opacity-60"
              >
                {approveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {approveMutation.isPending ? 'Saving...' : 'Approve & Save to Profile'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
