import { apiClient } from './api';
import type {
  AuthResponse,
  ConnectedAccounts,
  GoogleAuthPayload,
  GoogleNonceResponse,
  LinkGooglePayload,
  SetPasswordPayload,
} from '../types/auth';

export const authService = {
  async getGoogleNonce(): Promise<GoogleNonceResponse> {
    const res = await apiClient.get<GoogleNonceResponse>('/api/auth/google/nonce');
    return res.data;
  },

  async googleAuth(payload: GoogleAuthPayload): Promise<AuthResponse> {
    const res = await apiClient.post<AuthResponse>('/api/auth/google', payload);
    return res.data;
  },

  async getConnectedAccounts(): Promise<ConnectedAccounts> {
    const res = await apiClient.get<ConnectedAccounts>('/api/auth/connected-accounts');
    return res.data;
  },

  async linkGoogleAccount(payload: LinkGooglePayload): Promise<ConnectedAccounts> {
    const res = await apiClient.post<ConnectedAccounts>('/api/auth/google/link', payload);
    return res.data;
  },

  async disconnectGoogleAccount(): Promise<ConnectedAccounts> {
    const res = await apiClient.post<ConnectedAccounts>('/api/auth/google/disconnect');
    return res.data;
  },

  async setPassword(payload: SetPasswordPayload): Promise<void> {
    await apiClient.post('/api/auth/set-password', payload);
  },
};
