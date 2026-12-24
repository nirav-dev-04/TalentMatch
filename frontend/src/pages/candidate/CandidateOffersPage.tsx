import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CardListSkeleton,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SemanticStatusBadge,
} from '../../components/ui/EmeraldPrimitives';
import { useToast } from '../../components/ui/ToastContext';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';
import type { Offer } from '../../types/interviews';

export function CandidateOffersPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmAction, setConfirmAction] = useState<{
    offer: Offer;
    action: 'accept' | 'decline';
  } | null>(null);

  const { data: offers = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['candidate-offers'],
    queryFn: interviewService.getCandidateOffers,
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'decline' }) =>
      action === 'accept' ? interviewService.acceptOffer(id) : interviewService.declineOffer(id),
    onSuccess: (_, variables) => {
      setConfirmAction(null);
      showToast(
        variables.action === 'accept'
          ? 'Offer accepted! The recruiter can now confirm your hire.'
          : 'Offer declined.'
      );
      void queryClient.invalidateQueries({ queryKey: ['candidate-offers'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
    },
    onError: (err) => {
      setConfirmAction(null);
      showToast(extractApiErrorMessage(err, 'Unable to respond to offer.'), 'error');
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Offers"
        description="Review employment offers, compensation details, and respond before the deadline."
      />

      {isLoading ? (
        <CardListSkeleton count={2} />
      ) : isError ? (
        <ErrorState
          message={extractApiErrorMessage(error, 'Failed to load job offers.')}
          onRetry={() => void refetch()}
        />
      ) : offers.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No job offers received yet"
          description="Offers issued after completed interviews will appear here for your review."
          action={
            <Link
              to="/candidate/applications"
              className="rounded-xl border border-[#DDE7E1] bg-white px-4 py-2 text-xs font-semibold text-[#172B24] hover:bg-[#F5F8F6]"
            >
              View Applications
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {offers.map((offer) => (
            <div
              key={offer.id}
              className="rounded-2xl border border-[#DDE7E1] bg-white p-6 space-y-4"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#172B24]">
                    {offer.positionTitle}
                  </h2>
                  <p className="text-sm text-[#64746C]">
                    {offer.companyName} · {offer.jobTitle}
                  </p>
                </div>
                <SemanticStatusBadge status={offer.status} />
              </div>

              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#DDE7E1] bg-[#F5F8F6] p-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[#64746C]">Compensation</span>
                  <span className="font-semibold text-[#172B24]">
                    {offer.salaryAmount
                      ? `${offer.salaryCurrency} ${offer.salaryAmount.toLocaleString()} (${offer.salaryPeriod ?? ''})`
                      : 'As discussed'}
                  </span>
                </div>
                <div>
                  <span className="block text-[#64746C]">Proposed Joining</span>
                  <span className="font-semibold text-[#172B24]">
                    {offer.proposedJoiningDate || 'Flexible'}
                  </span>
                </div>
                <div>
                  <span className="block text-[#64746C]">Response Deadline</span>
                  <span className="font-semibold text-[#172B24]">
                    {new Date(offer.responseDeadline).toLocaleString()}
                  </span>
                </div>
              </div>

              {offer.offerMessage && (
                <p className="text-sm leading-relaxed text-[#64746C]">{offer.offerMessage}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  to={`/candidate/applications/${offer.applicationId}`}
                  className="text-xs font-semibold text-[#075E46] hover:underline"
                >
                  View Related Application →
                </Link>

                {offer.status === 'Issued' && (
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ offer, action: 'accept' })}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#075E46] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D8A62] cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept Offer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ offer, action: 'decline' })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline Offer
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmationDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.action === 'accept' ? 'Accept Job Offer?' : 'Decline Job Offer?'}
        description={
          confirmAction?.action === 'accept'
            ? `Confirm acceptance of the offer for ${confirmAction.offer.positionTitle} at ${confirmAction.offer.companyName}.`
            : `Confirm declining the offer for ${confirmAction?.offer.positionTitle ?? ''}. This decision will be recorded.`
        }
        confirmLabel={confirmAction?.action === 'accept' ? 'Accept Offer' : 'Decline Offer'}
        loadingLabel={confirmAction?.action === 'accept' ? 'Accepting...' : 'Declining...'}
        variant={confirmAction?.action === 'decline' ? 'danger' : 'primary'}
        isPending={respondMutation.isPending}
        onConfirm={() =>
          confirmAction &&
          respondMutation.mutate({ id: confirmAction.offer.id, action: confirmAction.action })
        }
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
