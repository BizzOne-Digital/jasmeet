"use client";

import { useMemo, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils";

export interface ReviewData {
  _id: string;
  name: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
}

function Stars({ value, size = "h-4 w-4" }: { value: number; size?: string }) {
  return (
    <span
      className="inline-flex gap-0.5"
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            size,
            n <= Math.round(value) ? "fill-gold text-gold" : "text-white/25"
          )}
        />
      ))}
    </span>
  );
}

export function ProductReviews({
  productId,
  initialReviews,
}: {
  productId: string;
  initialReviews: ReviewData[];
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");

  const average = useMemo(
    () =>
      reviews.length
        ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
        : 0,
    [reviews]
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError("");
    if (!rating) {
      setError("Please choose a star rating.");
      return;
    }
    const form = new FormData(formEl);
    setStatus("loading");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          name: String(form.get("name") || ""),
          email: String(form.get("email") || ""),
          title: String(form.get("title") || ""),
          comment: String(form.get("comment") || ""),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Unable to submit review");
      }
      setReviews((prev) => [json.data as ReviewData, ...prev]);
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Unable to submit review");
    }
  }

  return (
    <section id="reviews" className="mt-16 border-t border-white/10 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl">Customer reviews</h2>
          {reviews.length ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted">
              <Stars value={average} />
              <span>
                {average.toFixed(1)} · {reviews.length}{" "}
                {reviews.length === 1 ? "review" : "reviews"}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">
              No reviews yet. Be the first to share your experience.
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-6">
          {reviews.map((r) => (
            <li key={r._id} className="border-b border-white/10 pb-6">
              <div className="flex items-center gap-3">
                <Stars value={r.rating} />
                <span className="text-xs text-muted">
                  {new Date(r.createdAt).toLocaleDateString("en-CA", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
              {r.title ? (
                <p className="mt-2 font-medium text-beige">{r.title}</p>
              ) : null}
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-beige/80">
                {r.comment}
              </p>
              <p className="mt-3 text-xs uppercase tracking-[0.16em] text-muted">
                {r.name}
              </p>
            </li>
          ))}
        </ul>

        <div className="h-fit border border-white/10 bg-surface p-6">
          {status === "done" ? (
            <p className="text-sm text-beige">
              Thank you. Your review has been posted.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <h3 className="font-heading text-xl">Write a review</h3>
              <div>
                <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#F5F0E6]/70">
                  Your rating
                </p>
                <div
                  className="flex gap-1"
                  onMouseLeave={() => setHover(0)}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      aria-label={`${n} star${n > 1 ? "s" : ""}`}
                      aria-pressed={rating === n}
                      className="p-0.5"
                    >
                      <Star
                        className={cn(
                          "h-7 w-7 transition",
                          n <= (hover || rating)
                            ? "fill-gold text-gold"
                            : "text-white/25"
                        )}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <Input name="name" label="Name" required maxLength={80} />
              <Input
                name="email"
                type="email"
                label="Email"
                required
                hint="Never shown publicly"
              />
              <Input name="title" label="Title" maxLength={120} />
              <Textarea
                name="comment"
                label="Your review"
                required
                minLength={5}
                maxLength={2000}
              />
              {error ? <p className="text-sm text-red-400">{error}</p> : null}
              <Button type="submit" loading={status === "loading"} fullWidth>
                Post review
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
