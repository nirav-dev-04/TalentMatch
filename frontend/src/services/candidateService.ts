import { apiClient } from './api';
import type {
  CandidateProfile,
  Certification,
  Education,
  Experience,
  Project,
  Resume,
  Skill,
  UpdateCandidateProfilePayload,
} from '../types/candidate';

export const candidateService = {
  getMyProfile: async (): Promise<CandidateProfile> =>
    (await apiClient.get<CandidateProfile>('/api/candidates/me')).data,

  updateMyProfile: async (payload: UpdateCandidateProfilePayload): Promise<CandidateProfile> => {
    const cleaned = {
      ...payload,
      preferredJobType: payload.preferredJobType || null,
      preferredWorkMode: payload.preferredWorkMode || null,
      experienceLevel: payload.experienceLevel || null,
    };
    return (await apiClient.put<CandidateProfile>('/api/candidates/me', cleaned)).data;
  },

  addEducation: async (payload: Omit<Education, 'id'>): Promise<Education> =>
    (await apiClient.post<Education>('/api/candidates/me/educations', payload)).data,

  updateEducation: async (id: string, payload: Omit<Education, 'id'>): Promise<Education> =>
    (await apiClient.put<Education>(`/api/candidates/me/educations/${id}`, payload)).data,

  deleteEducation: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/educations/${id}`);
  },

  addExperience: async (payload: Omit<Experience, 'id'>): Promise<Experience> =>
    (await apiClient.post<Experience>('/api/candidates/me/experiences', payload)).data,

  updateExperience: async (id: string, payload: Omit<Experience, 'id'>): Promise<Experience> =>
    (await apiClient.put<Experience>(`/api/candidates/me/experiences/${id}`, payload)).data,

  deleteExperience: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/experiences/${id}`);
  },

  searchSkills: async (query: string): Promise<Skill[]> =>
    (await apiClient.get<Skill[]>('/api/skills', { params: { q: query || undefined } })).data,

  addSkill: async (payload: { skillId?: string; skillName?: string }): Promise<Skill> =>
    (await apiClient.post<Skill>('/api/candidates/me/skills', payload)).data,

  removeSkill: async (skillId: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/skills/${skillId}`);
  },

  addProject: async (payload: Omit<Project, 'id'>): Promise<Project> =>
    (await apiClient.post<Project>('/api/candidates/me/projects', payload)).data,

  updateProject: async (id: string, payload: Omit<Project, 'id'>): Promise<Project> =>
    (await apiClient.put<Project>(`/api/candidates/me/projects/${id}`, payload)).data,

  deleteProject: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/projects/${id}`);
  },

  addCertification: async (payload: Omit<Certification, 'id'>): Promise<Certification> =>
    (await apiClient.post<Certification>('/api/candidates/me/certifications', payload)).data,

  updateCertification: async (id: string, payload: Omit<Certification, 'id'>): Promise<Certification> =>
    (await apiClient.put<Certification>(`/api/candidates/me/certifications/${id}`, payload)).data,

  deleteCertification: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/candidates/me/certifications/${id}`);
  },

  getMyResumes: async (): Promise<Resume[]> =>
    (await apiClient.get<Resume[]>('/api/candidates/me/resumes')).data,

  uploadResume: async (file: File): Promise<Resume> => {
    const formData = new FormData();
    formData.append('file', file);
    return (
      await apiClient.post<Resume>('/api/candidates/me/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    ).data;
  },

  activateResume: async (id: string): Promise<Resume> =>
    (await apiClient.patch<Resume>(`/api/resumes/${id}/activate`)).data,

  deleteResume: async (id: string): Promise<void> => {
    await apiClient.delete(`/api/resumes/${id}`);
  },

  fetchResumeBlob: async (id: string, mode: 'download' | 'preview'): Promise<Blob> => {
    const response = await apiClient.get<Blob>(`/api/resumes/${id}/${mode}`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
