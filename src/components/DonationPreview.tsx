"use client";

// "Live preview" next to the donation form: the card receivers will see, built from what the
// donor has typed so far (nothing is saved). Missing values show a soft placeholder.
import { Clock, Eye, MapPin, Package, Timer } from "lucide-react";
import { useEffect, useMemo } from "react";
import { foodTypePhoto } from "@/components/DonationPhoto";
import type { PhotoChoice } from "@/components/PhotoPicker";
import { useI18n } from "@/i18n/client";
import { expiresSoon } from "@/i18n/format";
import { photoUrl } from "@/lib/photo-url";

/** What the donor has typed so far (form values are text). */
export type DonationDraft = {
  foodType: string;
  description: string;
  quantity: string;
  unit: string;
  pickupStart: string; // datetime-local value
  pickupEnd: string;
  expiryTime: string;
  address: string;
};

/** A form date value -> Date, or null if empty or not a real date. */
const asDate = (value: string) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

/** The preview card, updated as the donor types. */
export function DonationPreview({
  draft,
  photo,
  existingPhoto,
  donorName,
}: {
  draft: DonationDraft;
  photo: PhotoChoice;
  existingPhoto: string | null;
  donorName: string;
}) {
  const { t, f } = useI18n();

  // the chosen file as a temporary browser URL (released when it changes)
  const file = photo.kind === "file" ? photo.file : null;
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const src =
    preview ??
    (photo.kind === "keep" && existingPhoto ? photoUrl(existingPhoto) : foodTypePhoto(draft.foodType || "other"));

  const now = new Date();
  const expiry = asDate(draft.expiryTime);
  const start = asDate(draft.pickupStart);
  const end = asDate(draft.pickupEnd);
  const qty = Number(draft.quantity);
  const soon = expiry ? expiresSoon(expiry, now) : false;
  const missing = "text-subtle";

  return (
    <section aria-labelledby="preview-title" className="lg:sticky lg:top-28">
      <h2 id="preview-title" className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="h-2 w-2 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" aria-hidden />
        {t.donationForm.previewTitle}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.donationForm.previewText}</p>

      <div aria-hidden className="mt-4 overflow-hidden rounded-[20px] bg-white shadow-lift">
        <div className="relative aspect-16/10 bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob:), our photo route or a static file */}
          <img src={src} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-x-3 top-3 flex flex-wrap justify-between gap-2">
            {draft.foodType && (
              <span className="rounded-full bg-mint px-3 py-1 text-xs font-semibold text-mint-ink shadow-sm">
                {f.food(draft.foodType)}
              </span>
            )}
            {expiry && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                  soon ? "bg-[#ffdad6] text-danger" : "bg-accent-soft text-accent-ink"
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {f.expiresIn(expiry, now)}
              </span>
            )}
          </div>
        </div>
        <div className="space-y-3 p-5">
          <p className="truncate text-xs font-medium text-muted">
            <bdi>{donorName}</bdi>
          </p>
          <p
            dir="auto"
            className={`line-clamp-2 text-lg leading-snug font-semibold ltr:text-left rtl:text-right ${
              draft.description.trim() ? "text-ink" : missing
            }`}
          >
            {draft.description.trim() || t.donationForm.previewDescription}
          </p>
          <ul className="space-y-2 text-sm text-muted">
            <li className="flex items-center gap-2">
              <Package className="h-4 w-4 shrink-0" />
              {qty > 0 && draft.unit ? (
                <span className="font-medium text-ink">{f.quantity(qty, draft.unit)}</span>
              ) : (
                <span className={missing}>{t.donationForm.quantity}</span>
              )}
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
              {start && end ? (
                <span>{f.pickupWindow(start, end)}</span>
              ) : (
                <span className={missing}>{t.donation.pickupWindow}</span>
              )}
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-subtle" />
              {draft.address.trim() ? (
                <bdi className="line-clamp-1">{draft.address}</bdi>
              ) : (
                <span className={missing}>{t.donationForm.pickupAddress}</span>
              )}
            </li>
          </ul>
          <span className="flex h-10 items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-white">
            <Eye className="h-4 w-4" />
            {t.home.viewDetails}
          </span>
        </div>
      </div>
    </section>
  );
}
