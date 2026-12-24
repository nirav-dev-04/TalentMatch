import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { interviewService } from '../services/interviewService';
import type { AppNotification } from '../types/interviews';

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [open]);

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: interviewService.getUnreadCount,
    refetchInterval: 30000,
  });

  const { data: notificationsData, isLoading } = useQuery({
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
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-xl border border-[#DDE7E1] bg-white p-2 text-[#64746C] transition-colors hover:bg-[#E8F4EE] hover:text-[#075E46] cursor-pointer"
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#075E46] px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#DDE7E1] bg-white shadow-xl sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-[#DDE7E1] px-4 py-3">
              <span className="font-heading text-sm font-bold text-[#172B24]">Notifications</span>
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#075E46] hover:underline cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>

            <div className="max-h-80 divide-y divide-[#DDE7E1]/60 overflow-y-auto">
              {isLoading ? (
                <div className="p-6 text-center text-xs text-[#64746C]">Loading notifications...</div>
              ) : !notificationsData || notificationsData.items.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#64746C]">
                  No notifications yet. You&apos;re all caught up.
                </div>
              ) : (
                notificationsData.items.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenItem(n)}
                    className={`w-full px-4 py-3 text-left transition-colors hover:bg-[#F5F8F6] cursor-pointer ${
                      n.isRead ? 'bg-white' : 'bg-[#E8F4EE]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#172B24]">{n.title}</span>
                      {!n.isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0D8A62]" aria-label="Unread" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#64746C]">{n.message}</p>
                    <p className="mt-1 text-[10px] text-[#64746C]">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
