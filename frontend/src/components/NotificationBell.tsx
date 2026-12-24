import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { interviewService } from '../services/interviewService';
import type { AppNotification } from '../types/interviews';

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: interviewService.getUnreadCount,
    refetchInterval: 30000,
  });

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: () => interviewService.getNotifications(false, 1, 10),
    enabled: open,
  });

  const markReadMutation = useMutation({
    mutationFn: interviewService.markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: interviewService.markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-list'] });
    },
  });

  const handleOpenItem = (n: AppNotification) => {
    if (!n.isRead) {
      markReadMutation.mutate(n.id);
    }
    setOpen(false);
    if (user?.role === 'Candidate') {
      if (n.relatedEntityType === 'Interview') navigate('/candidate/interviews');
      else if (n.relatedEntityType === 'Offer') navigate('/candidate/offers');
      else if (n.relatedEntityType === 'Application' && n.relatedEntityId) {
        navigate(`/candidate/applications/${n.relatedEntityId}`);
      }
    } else if (user?.role === 'Recruiter') {
      if (n.relatedEntityType === 'Application' && n.relatedEntityId) {
        navigate(`/recruiter/applications/${n.relatedEntityId}`);
      } else if (n.relatedEntityType === 'Interview') {
        navigate('/recruiter/interviews');
      }
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#111827]">Notifications</span>
            <button
              type="button"
              onClick={() => markAllMutation.mutate()}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#4F46E5] hover:underline cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {!notificationsData || notificationsData.items.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              notificationsData.items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleOpenItem(n)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                    !n.isRead ? 'bg-indigo-50/40' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#111827]">{n.title}</p>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#4F46E5] mt-1 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
