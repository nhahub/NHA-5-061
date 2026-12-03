"use client";

// Past tab, completed reservation, receiver side: "Rate donor" opens a modal (design:
// food_rescue_rate_donor_modal) with the donor, what was picked up, 1-5 stars with a word for
// each level, and an optional comment. It sends POST /api/reviews.
// After saving (or if already rated) the card shows "You rated X stars".
// A modal <dialog> gives focus trapping, Escape to close and an inert page behind it.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleCheck, Star, X } from "lucide-react";
import { Stars } from "@/components/Stars";
import { inputClass } from "@/components/form-styles";
import { button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/core";

/** "Rate donor" button + the rating box (or "You rated X stars" once done). */
export function RateDonor({
  reservationId,
  donorName,
  myRating,
  what,
  pickedUp,
}: {
  reservationId: number;
  donorName: string;
  myRating: number | null;
  /** "12 kg of fruits & vegetables" (already formatted) */
  what: string;
  /** when it was picked up (already formatted) */
  pickedUp: string;
}) {
  const router = useRouter();
  const { t, locale, errorText } = useI18n();
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState<number | null>(myRating);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (saved !== null) {
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-secondary">
        <Stars value={saved} />
        {plural(locale, t.reviews.youRated, saved)}
      </p>
    );
  }

  const close = () => dialog?.close();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating < 1) {
      setError(t.reviews.chooseStars);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId, rating, comment }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errorText(data));
        return;
      }
      close();
      setSaved(rating);
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  const shown = hover || rating; // stars light up on hover, then stay on the chosen one
  const titleId = `rate-title-${reservationId}`;

  return (
    <>
      <button type="button" onClick={() => dialog?.showModal()} className={button("accent", "sm")}>
        <Star className="h-4 w-4" aria-hidden />
        {t.reviews.rateDonor}
      </button>

      <dialog
        ref={setDialog}
        aria-labelledby={titleId}
        // Click on the dimmed backdrop (outside the panel) closes it.
        onClick={(e) => e.target === dialog && close()}
        className="m-auto max-h-[92dvh] w-xl max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[28px] bg-white p-0 text-ink shadow-modal backdrop:bg-primary/40 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={submit} className="space-y-6 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-mint/60 px-3 py-1 text-[11px] font-semibold tracking-[0.08em] text-mint-ink uppercase">
                <Star className="h-3.5 w-3.5" aria-hidden />
                {t.reviews.eyebrow}
              </p>
              <h2 id={titleId} className="mt-3 text-2xl font-semibold tracking-tight">
                {fmt(t.reviews.modalTitle, { name: donorName })}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.reviews.modalText}</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={t.reviews.close}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-muted hover:text-primary"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>

          {/* the donor and what was picked up */}
          <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary font-heading text-lg font-bold text-mint"
              aria-hidden
            >
              {donorName.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                <bdi>{donorName}</bdi>
              </p>
              <p className="text-sm text-muted">{fmt(t.reviews.pickedUpLine, { what, date: pickedUp })}</p>
            </div>
          </div>

          {/* stars */}
          <fieldset className="rounded-2xl bg-surface px-4 py-5 text-center">
            <legend className="sr-only">{t.reviews.starsLabel}</legend>
            <p className="text-sm font-medium" aria-hidden>
              {t.reviews.question}
            </p>
            <div className="mt-3 flex justify-center gap-2" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <label
                  key={n}
                  className="cursor-pointer"
                  title={t.reviews.levels[n - 1]}
                  onMouseEnter={() => setHover(n)}
                >
                  <input
                    type="radio"
                    name={`rating-${reservationId}`}
                    value={n}
                    checked={rating === n}
                    onChange={() => {
                      setRating(n);
                      setError(null);
                    }}
                    className="peer sr-only"
                  />
                  <Star
                    aria-hidden
                    className={`h-10 w-10 rounded-lg transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${
                      n <= shown ? "fill-accent text-accent" : "text-accent/50 hover:scale-110"
                    }`}
                    strokeWidth={1.5}
                  />
                  <span className="sr-only">
                    {plural(locale, t.reviews.star, n)} · {t.reviews.levels[n - 1]}
                  </span>
                </label>
              ))}
            </div>
            <p
              className="mt-3 inline-flex min-h-7 items-center rounded-full bg-white px-3 text-sm font-semibold text-accent-ink"
              aria-live="polite"
            >
              {shown > 0 ? `${"★".repeat(shown)} ${t.reviews.levels[shown - 1]}` : ""}
            </p>
          </fieldset>

          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <label htmlFor={`comment-${reservationId}`} className="text-sm font-medium">
                {t.reviews.comment} <span className="font-normal text-muted">{t.common.optional}</span>
              </label>
              <span className="text-xs text-muted">{fmt(t.reviews.commentCount, { count: comment.length })}</span>
            </div>
            <textarea
              id={`comment-${reservationId}`}
              dir="auto"
              rows={4}
              maxLength={300}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={t.reviews.commentPlaceholder}
              className={inputClass}
            />
          </div>

          {rating > 0 && (
            <p className="flex items-center gap-3 rounded-2xl bg-mint/40 p-4 text-sm font-medium text-mint-ink">
              <CircleCheck className="h-5 w-5 shrink-0" aria-hidden />
              {fmt(t.reviews.summary, { name: donorName, stars: plural(locale, t.reviews.star, rating) })}
            </p>
          )}

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} className={button("ghost", "lg")}>
              {t.reviews.cancel}
            </button>
            <button type="submit" disabled={pending} className={button("primary", "lg", "sm:min-w-48")}>
              <Star className="h-4 w-4" aria-hidden />
              {pending ? t.reviews.submitting : t.reviews.submit}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
