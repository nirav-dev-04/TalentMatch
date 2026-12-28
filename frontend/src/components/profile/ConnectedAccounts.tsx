import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Link2, Loader2, Shield, Unlink } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../features/auth/AuthContext';
import { extractApiErrorMessage } from '../../services/api';
import { authService } from '../../services/authService';
import { useToast } from '../ui/ToastContext';
import { GoogleAccountLinkDialog } from './GoogleAccountLinkDialog';

export function ConnectedAccounts() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);

  const isAdmin = user?.role === 'Admin';

  const { data, isLoading } = useQuery({
    queryKey: ['connected-accounts'],
    queryFn: authService.getConnectedAccounts,
    enabled: Boolean(user) && !isAdmin,
  });

  const disconnectMutation = useMutation({
    mutationFn: authService.disconnectGoogleAccount,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['connected-accounts'] });
      await refreshUser();
      showToast('Google account disconnected.', 'success');
    },
    onError: (err) => {
      showToast(extractApiErrorMessage(err, 'Unable to disconnect Google account.'), 'error');
    },
  });

  if (!user || isAdmin) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[#DDE7E1] bg-white p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-3 border-b border-[#DDE7E1] pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F4EE] text-[#075E46]">
          <Link2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="font-heading text-base font-semibold text-[#172B24]">
            Connected Accounts
          </h2>
          <p className="text-xs text-[#64746C]">
            Manage external sign-in providers linked to your TalentMatch account
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-[#64746C]">
          <Loader2 className="h-4 w-4 animate-spin text-[#075E46]" />
          <span>Loading connected accounts...</span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#172B24]">Google</span>
                {data?.googleConnected ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#075E46]">
                    <CheckCircle2 className="h-3 w-3" />
                    Connected
                  </span>
                ) : (
                  <span className="rounded-full border border-[#DDE7E1] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64746C]">
                    Not Connected
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64746C]">
                {data?.googleConnected
                  ? `Linked email: ${data.googleEmail ?? user.email}`
                  : 'Connect Google for one-click sign-in and profile photo sync.'}
              </p>
            </div>

            {data?.googleConnected ? (
              <button
                type="button"
                disabled={!data.canDisconnectGoogle || disconnectMutation.isPending}
                title={
                  !data.canDisconnectGoogle
                    ? 'Set a local password first before disconnecting Google.'
                    : 'Disconnect Google account'
                }
                onClick={() => disconnectMutation.mutate()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {disconnectMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unlink className="h-3.5 w-3.5" />
                )}
                Disconnect Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setLinkDialogOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D8A62]"
              >
                <Link2 className="h-3.5 w-3.5" />
                Connect Google Account
              </button>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-[#172B24]">
              <Shield className="h-4 w-4 text-[#075E46]" />
              Local Email &amp; Password Sign-In
            </span>
            <span className="font-semibold text-[#075E46]">
              {data?.hasPassword ? 'Enabled' : 'Not Set (Google-Only)'}
            </span>
          </div>
        </div>
      )}

      <GoogleAccountLinkDialog
        open={linkDialogOpen}
        hasPassword={data?.hasPassword ?? true}
        onClose={() => setLinkDialogOpen(false)}
        onLinked={async () => {
          await queryClient.invalidateQueries({ queryKey: ['connected-accounts'] });
          await refreshUser();
          showToast('Google account connected successfully.', 'success');
        }}
      />
    </div>
  );
}
