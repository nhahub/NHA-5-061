"use client";

// Choose, replace or remove a donation photo, with a preview. Nothing is uploaded here:
// the form sends the choice when it is saved. A quick check runs in the browser
// (real type from the first bytes + size) so mistakes show at once; the server checks again.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { DonationPhoto } from "@/components/DonationPhoto";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";
import { photoUrl } from "@/lib/photo-url";
import { MAX_PHOTO_BYTES, MAX_PHOTO_MB, PHOTO_ACCEPT, detectPhotoType } from "@/lib/photo-type";

/** What will happen to the photo when the form is saved. */
export type PhotoChoice = { kind: "keep" } | { kind: "file"; file: File } | { kind: "remove" };

/** Pick a photo for a donation. `value` is the new file (or null = remove); `existing` is the saved photo. */
export function PhotoPicker({
  existing,
  foodType,
  value,
  onChange,
  serverError,
}: {
  existing: string | null; // the saved photo (edit), or null
  foodType: string;
  value: PhotoChoice;
  onChange: (choice: PhotoChoice) => void;
  serverError?: string;
}) {
  const { t } = useI18n();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  // A temporary browser URL for the chosen file; released when it changes or the form closes.
  const file = value.kind === "file" ? value.file : null;
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function pick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again still fires "change"
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      setError(fmt(t.errors.photoTooBig, { mb: MAX_PHOTO_MB }));
      return;
    }
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!detectPhotoType(head)) {
      setError(t.errors.photoType);
      return;
    }
    setError(null);
    onChange({ kind: "file", file });
  }

  const showing = value.kind === "file" ? preview : value.kind === "keep" && existing ? photoUrl(existing) : null;
  const hasPhoto = showing !== null;
  const message = error ?? serverError;

  return (
    <div>
      <p className="sr-only">{t.donationForm.photo}</p>
      <div className="flex flex-col gap-4">
        <div className="relative h-56 w-full overflow-hidden rounded-2xl bg-surface sm:h-64">
          {hasPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview (blob:) or our own route
            <img src={showing} alt={t.donationForm.photo} className="h-full w-full object-cover" />
          ) : (
            <DonationPhoto
              imageFile={null}
              foodType={foodType || "other"}
              alt=""
              className="h-full w-full"
              label={t.donationForm.noPhoto}
              iconClass="text-5xl"
              fallback="icon"
            />
          )}
        </div>

        <div className="space-y-2 text-sm">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={PHOTO_ACCEPT}
            onChange={pick}
            className="sr-only"
            aria-describedby={`${inputId}-hint`}
          />
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={inputId}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className="inline-flex h-10 cursor-pointer items-center rounded-full border-[1.5px] border-primary px-5 font-semibold text-primary hover:bg-primary/4 focus:ring-2 focus:ring-mint focus:outline-none"
            >
              {hasPhoto ? t.donationForm.replacePhoto : t.donationForm.choosePhoto}
            </label>
            {hasPhoto && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  onChange(existing ? { kind: "remove" } : { kind: "keep" });
                }}
                className="inline-flex h-10 items-center rounded-full px-4 font-semibold text-danger hover:bg-danger/5"
              >
                {t.donationForm.removePhoto}
              </button>
            )}
            {value.kind === "remove" && (
              <button
                type="button"
                onClick={() => onChange({ kind: "keep" })}
                className="inline-flex h-10 items-center rounded-full px-4 font-semibold text-secondary hover:bg-surface"
              >
                {t.donationForm.keepPhoto}
              </button>
            )}
          </div>
          <p id={`${inputId}-hint`} className="text-xs text-muted">
            {t.donationForm.photoHint}
          </p>
          {value.kind === "remove" && <p className="text-xs text-muted">{t.donationForm.photoWillBeRemoved}</p>}
          {message && (
            <p role="alert" className="text-sm text-danger">
              {message}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
