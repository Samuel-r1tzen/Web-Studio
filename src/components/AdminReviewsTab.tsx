import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { ClientReview } from '../types/studio';
import { ReviewCard } from './ReviewCard';

interface AdminReviewsTabProps {
  reviews: ClientReview[];
  onSaveReview: (review: ClientReview) => void;
  onToggleHidden: (id: string) => void;
  onDeleteReview: (id: string) => void;
}

export function AdminReviewsTab({
  reviews,
  onSaveReview,
  onToggleHidden,
  onDeleteReview,
}: AdminReviewsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [business, setBusiness] = useState('');
  const [quote, setQuote] = useState('');
  const [rating, setRating] = useState(5);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setEditingId(null);
    setClientName('');
    setBusiness('');
    setQuote('');
    setRating(5);
    setYear(String(new Date().getFullYear()));
    setHidden(false);
    setError('');
  };

  const loadForEdit = (r: ClientReview) => {
    setEditingId(r.id);
    setClientName(r.clientName);
    setBusiness(r.business);
    setQuote(r.quote);
    setRating(r.rating);
    setYear(r.year);
    setHidden(Boolean(r.hidden));
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!clientName.trim()) {
      setError('Enter the client’s name.');
      return;
    }
    if (!quote.trim()) {
      setError('Enter the client’s review quote.');
      return;
    }

    onSaveReview({
      id: editingId || `review-${Date.now()}`,
      clientName: clientName.trim(),
      business: business.trim() || 'Business Client',
      quote: quote.trim(),
      rating,
      year: year.trim() || String(new Date().getFullYear()),
      hidden,
      createdAt: editingId
        ? reviews.find((r) => r.id === editingId)?.createdAt || Date.now()
        : Date.now(),
    });
    reset();
  };

  const draftReview: ClientReview = {
    id: editingId || 'draft',
    clientName: clientName.trim(),
    business: business.trim(),
    quote: quote.trim(),
    rating,
    year: year.trim() || String(new Date().getFullYear()),
    createdAt: Date.now(),
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-6 rounded-xl bg-[#0c0e12] border border-[#262a32] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <p className="font-jetbrains text-xs text-[#7ea2ea]">
              // {editingId ? 'Edit client review' : 'Add client review'}
            </p>
            {editingId && (
              <button
                type="button"
                onClick={reset}
                className="font-jetbrains text-[11px] text-[#a8adb6] hover:text-[#f4f5f7] cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                Client name *
              </span>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                Business / Role
              </span>
              <input
                type="text"
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                Rating
              </span>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] outline-none"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5 stars
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                Year
              </span>
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] outline-none tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-jetbrains text-[11px] text-[#a8adb6]">
              Client message / review *
            </span>
            <textarea
              rows={4}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none resize-none"
            />
          </label>

          <label className="inline-flex items-center gap-2 font-jetbrains text-xs text-[#a8adb6] cursor-pointer">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
              className="accent-[#1b4aa8]"
            />
            Keep hidden from homepage for now
          </label>

          {error && (
            <p className="font-jetbrains text-xs text-red-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
          >
            {editingId ? 'Save Review Changes' : 'Publish Review to Homepage'}
          </button>
        </form>

        {/* Live Preview */}
        <div className="xl:col-span-6 rounded-xl bg-[#0c0e12] border border-[#262a32] p-6 studio-grid-bg">
          <p className="font-jetbrains text-[11px] text-[#6a707b] mb-4">
            Live preview on your homepage
          </p>
          <ReviewCard review={draftReview} />
        </div>
      </div>

      {/* Existing Reviews List */}
      <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] overflow-hidden">
        <div className="border-b border-[#262a32] px-6 py-4">
          <p className="font-jetbrains text-xs text-[#7ea2ea]">
            // Saved reviews ({reviews.length})
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="px-6 py-12 text-center font-jetbrains text-xs text-[#6a707b]">
            No reviews added yet. Add your first client response above.
          </div>
        ) : (
          <div>
            {reviews.map((r) => (
              <div
                key={r.id}
                className="px-6 py-4 border-b last:border-b-0 border-[#262a32] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-archivo-intro text-sm font-bold text-[#f4f5f7]">
                    {r.clientName}{' '}
                    <span className="font-jetbrains font-normal text-xs text-[#6a707b]">
                      · {r.business} · {r.rating}/5
                    </span>
                  </p>
                  <p className="text-sm text-[#a8adb6] mt-1 line-clamp-2 max-w-2xl">
                    “{r.quote}”
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => loadForEdit(r)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-xs text-[#f4f5f7] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHidden(r.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-jetbrains text-xs cursor-pointer ${
                      r.hidden
                        ? 'bg-[#0a2559]/50 border-[#5b8def]/50 text-[#7ea2ea]'
                        : 'bg-[#14171c] border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7]'
                    }`}
                  >
                    {r.hidden ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        Hidden
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" />
                        Visible
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReview(r.id)}
                    className="p-2 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] text-[#a8adb6] hover:text-red-400 cursor-pointer"
                    aria-label={`Delete review from ${r.clientName}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
