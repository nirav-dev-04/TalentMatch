import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { extractApiErrorMessage } from '../../services/api';
import { aiService } from '../../services/aiService';
import { candidateService } from '../../services/candidateService';
import type { ParsedResumeData } from '../../types/ai';
import type { Resume } from '../../types/candidate';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function CandidateResumesPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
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

  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ['candidate-resumes'],
    queryFn: candidateService.getMyResumes,
    refetchInterval: (q) =>
      q.state.data?.some((r) => r.parsingStatus === 'Processing') ? 3000 : false,
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['candidate-resumes'] });
    void queryClient.invalidateQueries({ queryKey: ['candidate-profile'] });
  };

  const uploadMutation = useMutation({
    mutationFn: candidateService.uploadResume,
    onSuccess: (uploaded) => {
      setFeedback({ type: 'success', message: `Uploaded "${uploaded.originalFileName}" and set as active.` });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Failed to upload resume.') });
    },
  });

  const activateMutation = useMutation({
    mutationFn: candidateService.activateResume,
    onSuccess: (activated) => {
      setFeedback({ type: 'success', message: `"${activated.originalFileName}" is now your active resume.` });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Failed to activate resume.') });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: candidateService.deleteResume,
    onSuccess: () => {
      setDeleteTarget(null);
      setFeedback({ type: 'success', message: 'Resume deleted.' });
      invalidateAll();
    },
    onError: (err) => {
      setDeleteTarget(null);
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Failed to delete resume.') });
    },
  });

  const parseMutation = useMutation({
    mutationFn: (resumeId: string) => aiService.parseResume(resumeId, true),
    onSuccess: () => {
      setFeedback({ type: 'success', message: 'Resume queued for AI parsing.' });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'AI resume parsing is unavailable.') });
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
      setFeedback({ type: 'success', message: 'Approved resume data saved to your profile.' });
      invalidateAll();
    },
    onError: (err) => {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Failed to save parsed data.') });
    },
  });

  const openReviewModal = async (resumeId: string) => {
    setFeedback(null);
    try {
      const result = await aiService.getParseResult(resumeId);
      setEditedData(result.extractedData);
      setSkillsText(result.extractedData.skills.join(', '));
      setReviewResumeId(resumeId);
    } catch (err) {
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'No parsed data available yet.') });
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setFeedback(null);

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setFeedback({ type: 'error', message: 'Only PDF (.pdf) files are accepted.' });
      return;
    }

    if (file.size === 0) {
      setFeedback({ type: 'error', message: 'Selected file is empty.' });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFeedback({ type: 'error', message: 'Resume file size cannot exceed 5 MB.' });
      return;
    }

    uploadMutation.mutate(file);
  };

  const handleDownloadOrPreview = async (resume: Resume, mode: 'download' | 'preview') => {
    setFeedback(null);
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
      setFeedback({ type: 'error', message: extractApiErrorMessage(err, 'Unable to access resume file.') });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">My Resumes</h1>
        <p className="text-sm text-slate-500 mt-1">
          Upload PDF versions of your resume (max 5 MB). Only one resume is active at a time.
        </p>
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
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer bg-white ${
          isDragging
            ? 'border-[#4F46E5] bg-[#4F46E5]/5'
            : 'border-slate-300 hover:border-[#4F46E5]/60'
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
        <div className="h-12 w-12 rounded-2xl bg-[#4F46E5]/10 text-[#4F46E5] flex items-center justify-center mx-auto mb-3">
          {uploadMutation.isPending ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>
        <p className="text-sm font-medium text-[#111827]">
          {uploadMutation.isPending ? 'Uploading resume...' : 'Drag and drop your PDF resume here, or click to browse'}
        </p>
        <p className="text-xs text-slate-500 mt-1">PDF only · Maximum file size 5 MB</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-[#111827]">Uploaded Resumes</h2>
        </div>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#4F46E5]" />
          </div>
        ) : resumes.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No resumes uploaded yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {resumes.map((resume) => (
              <li
                key={resume.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium text-[#111827] truncate">
                        {resume.originalFileName}
                      </p>
                      {resume.isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                          <Star className="w-3 h-3" />
                          Active
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {resume.parsingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Uploaded {new Date(resume.uploadedAt).toLocaleString()} ·{' '}
                      {(resume.fileSize / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {(resume.parsingStatus === 'Pending' || resume.parsingStatus === 'Failed') && (
                    <button
                      type="button"
                      disabled={parseMutation.isPending}
                      onClick={() => parseMutation.mutate(resume.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-[#4F46E5] hover:bg-indigo-100 text-xs font-medium cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {resume.parsingStatus === 'Failed' ? 'Retry Parse' : 'Parse with AI'}
                    </button>
                  )}
                  {resume.parsingStatus === 'Completed' && (
                    <button
                      type="button"
                      onClick={() => void openReviewModal(resume.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      Review &amp; Approve
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDownloadOrPreview(resume, 'preview')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadOrPreview(resume, 'download')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  {!resume.isActive && (
                    <button
                      type="button"
                      disabled={activateMutation.isPending}
                      onClick={() => activateMutation.mutate(resume.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                    >
                      Set Active
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(resume)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 text-[#DC2626] hover:bg-red-50 text-xs font-medium cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">Delete Resume?</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.originalFileName}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="px-4 py-2 rounded-xl bg-[#DC2626] text-white text-sm font-medium hover:bg-red-700 cursor-pointer disabled:opacity-60"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {reviewResumeId && editedData && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#111827]">Review AI-Extracted Resume Data</h3>
              <button
                type="button"
                onClick={() => {
                  setReviewResumeId(null);
                  setEditedData(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select which extracted fields to merge into your profile. Existing verified entries will not be overwritten.
            </p>

            <div className="space-y-3 text-sm">
              <label className="flex items-center gap-2 font-medium text-xs">
                <input type="checkbox" checked={acceptSummary} onChange={(e) => setAcceptSummary(e.target.checked)} />
                Accept Professional Summary
              </label>
              <textarea
                rows={3}
                value={editedData.professionalSummary ?? ''}
                onChange={(e) => setEditedData({ ...editedData, professionalSummary: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />

              <label className="flex items-center gap-2 font-medium text-xs">
                <input type="checkbox" checked={acceptSkills} onChange={(e) => setAcceptSkills(e.target.checked)} />
                Accept Skills (comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
              />

              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={acceptEducation} onChange={(e) => setAcceptEducation(e.target.checked)} />
                  Education ({editedData.education.length})
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={acceptExperiences} onChange={(e) => setAcceptExperiences(e.target.checked)} />
                  Experiences ({editedData.experiences.length})
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={acceptProjects} onChange={(e) => setAcceptProjects(e.target.checked)} />
                  Projects ({editedData.projects.length})
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={acceptCertifications} onChange={(e) => setAcceptCertifications(e.target.checked)} />
                  Certifications ({editedData.certifications.length})
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setReviewResumeId(null);
                  setEditedData(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={approveMutation.isPending}
                onClick={() => approveMutation.mutate()}
                className="px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA] cursor-pointer disabled:opacity-60"
              >
                {approveMutation.isPending ? 'Saving...' : 'Approve & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
