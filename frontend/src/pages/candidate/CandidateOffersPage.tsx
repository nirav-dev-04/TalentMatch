import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { extractApiErrorMessage } from '../../services/api';
import { interviewService } from '../../services/interviewService';
import type { Offer } from '../../types/interviews';

export function CandidateOffersPage() {
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<{ offer: Offer; action: 'accept' | 'decline' } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: offers = [], isLoading } = useQuery({
    queryKey: ['candidate-offers'],
    queryFn: interviewService.getCandidateOffers,
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'decline' }) =>
      action === 'accept' ? interviewService.acceptOffer(id) : interviewService.declineOffer(id),
    onSuccess: () => {
      setConfirmAction(null);
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['candidate-offers'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-applications'] });
      void queryClient.invalidateQueries({ queryKey: ['candidate-dashboard-summary'] });
    },
    onError: (err) => {
      setConfirmAction(null);
      setErrorMsg(extractApiErrorMessage(err, 'Unable to respond to offer.'));
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-7 h-7 animate-spin text-[#4F46E5]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827]">Job Offers</h1>
        <p className="text-sm text-slate-500 mt-1">Review and respond to offers you have received.</p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-[#DC2626] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {offers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          No job offers received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {offers.map((offer) => (
            <div key={offer.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#111827]">{offer.positionTitle}</h2>
                  <p className="text-sm text-slate-600">{offer.companyName} · {offer.jobTitle}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium w-fit ${
                    offer.status === 'Accepted'
                      ? 'bg-emerald-100 text-emerald-800'
                      : offer.status === 'Issued'
                      ? 'bg-[#4F46E5]/10 text-[#4F46E5]'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {offer.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Compensation</span>
                  <span className="font-medium text-[#111827]">
                    {offer.salaryAmount
                      ? `${offer.salaryCurrency} ${offer.salaryAmount.toLocaleString()} (${offer.salaryPeriod ?? ''})`
                      : 'As discussed'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Proposed Joining</span>
                  <span className="font-medium text-[#111827]">
                    {offer.proposedJoiningDate || 'Flexible'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Response Deadline</span>
                  <span className="font-medium text-[#111827]">
                    {new Date(offer.responseDeadline).toLocaleString()}
                  </span>
                </div>
              </div>

              {offer.offerMessage && (
                <p className="text-sm text-slate-600 whitespace-pre-line">{offer.offerMessage}</p>
              )}

              {offer.status === 'Issued' && (
                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ offer, action: 'accept' })}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Accept Offer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ offer, action: 'decline' })}
                    className="px-4 py-2 rounded-xl border border-red-200 text-[#DC2626] hover:bg-red-50 text-xs font-medium cursor-pointer"
                  >
                    Decline Offer
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {confirmAction && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111827]">
              {confirmAction.action === 'accept' ? 'Accept Job Offer?' : 'Decline Job Offer?'}
            </h3>
            <p className="text-sm text-slate-600">
              Confirm your decision for <strong>{confirmAction.offer.positionTitle}</strong> at{' '}
              <strong>{confirmAction.offer.companyName}</strong>.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={respondMutation.isPending}
                onClick={() =>
                  respondMutation.mutate({ id: confirmAction.offer.id, action: confirmAction.action })
                }
                className={`px-4 py-2 rounded-xl text-white text-sm font-medium cursor-pointer disabled:opacity-60 ${
                  confirmAction.action === 'accept'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#DC2626] hover:bg-red-700'
                }`}
              >
                {respondMutation.isPending ? 'Submitting...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
