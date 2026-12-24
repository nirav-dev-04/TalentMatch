import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ComingSoonPage({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 max-w-xl mx-auto text-center space-y-4">
      <div className="h-12 w-12 rounded-2xl bg-[#4F46E5]/10 text-[#4F46E5] flex items-center justify-center mx-auto">
        <Clock className="w-6 h-6" />
      </div>
      <h1 className="text-xl font-semibold text-[#111827]">{title}</h1>
      <p className="text-sm text-slate-600">{description}</p>
      <div className="pt-2">
        <Link
          to="/candidate/dashboard"
          className="inline-flex items-center px-4 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA]"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
