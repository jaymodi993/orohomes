'use client';

import { useState } from 'react';
import { Star, MessageSquarePlus } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { useToast } from './ToastProvider';

export default function ReviewSection({ pgId, initialReviews = [] }) {
  const { toast } = useToast();
  const [reviews, setReviews] = useState(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [userName, setUserName] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visibleReviews = reviews.filter((r) => r.is_visible !== false);
  const avgRating =
    visibleReviews.length > 0
      ? (
          visibleReviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) /
          visibleReviews.length
        ).toFixed(1)
      : 'New';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userName.trim()) {
      toast('Please enter your name.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pg_id: pgId,
          user_name: userName.trim(),
          rating,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post review');
      setReviews((prev) => [data.review, ...prev]);
      setUserName('');
      setRating(5);
      setComment('');
      setShowForm(false);
      toast('Thanks for sharing your review!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-2xl font-extrabold text-[#0f2942]">
            <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
            {avgRating}
          </div>
          <span className="text-sm text-slate-500 font-medium">
            ({visibleReviews.length} {visibleReviews.length === 1 ? 'review' : 'reviews'})
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 hover:border-[#0d9488] hover:text-[#0d9488] text-sm font-semibold text-[#0f2942] transition cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          Write a Review
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-3"
        >
          <h4 className="font-bold text-sm text-[#0f2942]">Share your stay experience</h4>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-0.5 cursor-pointer"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`w-6 h-6 transition ${
                    star <= (hoverRating || rating)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
            <span className="text-xs font-semibold text-slate-600 ml-2">{rating} / 5</span>
          </div>

          <input
            type="text"
            required
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Your name (e.g., Rahul S.)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How are the rooms, food, Wi-Fi, safety, and management?"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Post Review'}
            </button>
          </div>
        </form>
      )}

      {visibleReviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No reviews yet. Be the first resident to share your experience!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleReviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#0f2942] text-white font-bold text-xs flex items-center justify-center uppercase">
                    {(rev.user_name || 'G').slice(0, 1)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0f2942]">{rev.user_name}</p>
                    <p className="text-[11px] text-slate-400">{formatDate(rev.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
              </div>
              {rev.comment && (
                <p className="text-sm text-slate-600 leading-relaxed">{rev.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
