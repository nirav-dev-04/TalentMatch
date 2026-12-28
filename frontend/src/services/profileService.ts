import { apiClient } from './api';
import type { AvatarPreference, User } from '../types/auth';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:5285';

export function resolveUserAvatarUrl(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  if (avatarUrl.startsWith('/api/')) {
    return `${API_BASE.replace(/\/$/, '')}${avatarUrl}`;
  }
  return avatarUrl;
}

export const profileService = {
  async uploadAvatar(file: File): Promise<User> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<User>('/api/profile/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async deleteAvatar(): Promise<User> {
    const res = await apiClient.delete<User>('/api/profile/avatar');
    return res.data;
  },

  async updateAvatarPreference(preference: AvatarPreference): Promise<User> {
    const res = await apiClient.put<User>('/api/profile/avatar-preference', { preference });
    return res.data;
  },
};
