import { Star } from 'lucide-react';
import { ClientReview } from '../types/studio';

interface ReviewCardProps {
  review: ClientReview;
}

export function ReviewCard({ review }: ReviewCardProps) {
  const stars = Math.min(5, Math.max(1, Math.round(review.rating || 5)));

  return (
    <article className="flex flex-col justify-between rounded-2xl bg-[#0c0e12] border border-[#262a32] p-7">
      <div>
        <div
          className="flex items-center gap-1 mb-5"
          aria-label={`${stars} out of 5 stars`}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < stars
                  ? 'fill-[#5b8def] text-[#5b8def]'
                  : 'fill-transparent text-[#262a32]'
              }`}
              aria-hidden="true"
            />
          ))}
        </div>
        <blockquote className="text-base text-[#f4f5f7] leading-relaxed">
          {review.quote ? `“${review.quote}”` : ''}
        </blockquote>
      </div>

      <footer className="mt-7 pt-5 border-t border-[#262a32]">
        <p className="font-archivo-intro font-bold text-sm text-[#f4f5f7]">
          {review.clientName}
        </p>
        <p className="font-jetbrains text-xs text-[#a8adb6] mt-0.5">
          {[review.business, review.year].filter(Boolean).join(' · ')}
        </p>
      </footer>
    </article>
  );
}
