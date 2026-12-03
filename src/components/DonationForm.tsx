"use client";

// Add / edit donation form (design: food_rescue_post_surplus_donation): seven numbered
// sections, with a live preview of the receiver's card on the side.
// Shows each server validation error (translated) under its field.
// Photo: chosen with <PhotoPicker>. New donation = one multipart request (fields + photo).
// Edit = PATCH the fields, then upload / remove the photo (PUT / DELETE …/photo).
import {
  Check,
  CupSoda,
  Croissant,
  Carrot,
  Drumstick,
  LocateFixed,
  Milk,
  Package,
  Send,
  Soup,
  UtensilsCrossed,
  Wheat,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type DonationDraft, DonationPreview } from "@/components/DonationPreview";
import { errorBoxClass, inputClass, labelClass } from "@/components/form-styles";
import { LocationPickerLazy } from "@/components/map/MapLoaders";
import { type PhotoChoice, PhotoPicker } from "@/components/PhotoPicker";
import { button } from "@/components/ui/button";
import { card } from "@/components/ui/styles";
import { useIsClient } from "@/components/useIsClient";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";
import { FOOD_TYPES, UNITS } from "@/lib/donation-rules";

/** A saved donation's values, used to fill the form when editing. */
type DonationFormValues = {
  foodType: string;
  description: string;
  quantity: number;
  unit: string;
  imageFile: string | null; // the saved photo, if any
  expiryTime: string; // ISO
  pickupStart: string; // ISO
  pickupEnd: string; // ISO
  address: string;
  lat: number;
  lng: number;
  notes: string | null;
};

/** "create" = new donation (empty form); "edit" = change an existing one (form filled from `initial`). */
type Props = { donorName: string } & (
  | { mode: "create"; donationId?: never; initial?: never }
  | { mode: "edit"; donationId: number; initial: DonationFormValues }
);

/** The icon on each food type button. */
const FOOD_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  cooked_meals: Soup,
  bakery: Croissant,
  fruits_vegetables: Carrot,
  dairy: Milk,
  meat_poultry: Drumstick,
  canned_goods: Package,
  dry_goods: Wheat,
  beverages: CupSoda,
  other: UtensilsCrossed,
};

/** ISO date -> "YYYY-MM-DDTHH:mm" in the visitor's local time (what datetime-local expects). */
function toLocalInput(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DDTHH:mm" (local) -> ISO string, or undefined if empty/invalid. */
function fromLocalInput(value: string): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

/** The red message under a field (nothing if there is no error). */
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm text-danger">{message}</p>;
}

/** One numbered card of the form ("Step 01 · Food type"). */
function Section({
  n,
  title,
  aside,
  children,
}: {
  n: number;
  title: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section className={`${card} p-5 sm:p-7`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-secondary uppercase">
            {fmt(t.home.stepLabel, { n: `0${n}` })}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">{title}</h2>
        </div>
        {aside}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

/** The whole donation form: fields, photo, map, preview, and sending it to the API. */
export function DonationForm({ mode, donationId, initial, donorName }: Props) {
  const router = useRouter();
  const isClient = useIsClient();
  const { t, f, errorText, fieldErrors } = useI18n();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [coords, setCoords] = useState({
    lat: initial ? String(initial.lat) : "",
    lng: initial ? String(initial.lng) : "",
  });
  const [photo, setPhoto] = useState<PhotoChoice>({ kind: "keep" });
  const [foodType, setFoodType] = useState(initial?.foodType ?? "");
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  // What the preview shows: the fields as they are typed (the form itself stays uncontrolled).
  const [draft, setDraft] = useState<Omit<DonationDraft, "foodType">>(() => ({
    description: initial?.description ?? "",
    quantity: initial ? String(initial.quantity) : "",
    unit: initial?.unit ?? "",
    pickupStart: toLocalInput(initial?.pickupStart),
    pickupEnd: toLocalInput(initial?.pickupEnd),
    expiryTime: toLocalInput(initial?.expiryTime),
    address: initial?.address ?? "",
  }));

  function readDraft(form: HTMLFormElement) {
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "");
    setDraft({
      description: text("description"),
      quantity: text("quantity"),
      unit: text("unit"),
      pickupStart: text("pickupStart"),
      pickupEnd: text("pickupEnd"),
      expiryTime: text("expiryTime"),
      address: text("address"),
    });
  }

  function shareMyLocation() {
    if (!("geolocation" in navigator)) {
      setLocationMessage(t.donationForm.locationUnsupported);
      return;
    }
    setLocating(true);
    setLocationMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
        setLocating(false);
        setLocationMessage(t.donationForm.locationAdded);
      },
      () => {
        setLocating(false);
        setLocationMessage(t.donationForm.locationFailed);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setFormError(null);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const number = (value: string) => (value.trim() === "" ? undefined : Number(value));

    const body = {
      foodType: text("foodType"),
      description: text("description"),
      quantity: number(text("quantity")),
      unit: text("unit"),
      pickupStart: fromLocalInput(text("pickupStart")),
      pickupEnd: fromLocalInput(text("pickupEnd")),
      expiryTime: fromLocalInput(text("expiryTime")),
      address: text("address"),
      lat: number(coords.lat),
      lng: number(coords.lng),
      notes: text("notes"),
    };

    try {
      let res: Response;
      if (mode === "create" && photo.kind === "file") {
        // One request: the fields (as JSON) and the photo together.
        const multipart = new FormData();
        multipart.append("data", JSON.stringify(body));
        multipart.append("photo", photo.file);
        res = await fetch("/api/donations", { method: "POST", body: multipart });
      } else {
        res = await fetch(mode === "create" ? "/api/donations" : `/api/donations/${donationId}`, {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(fieldErrors(data));
        setFormError(data.fields ? t.donationForm.fixFields : errorText(data));
        return;
      }

      // Edit: now apply the photo change.
      if (mode === "edit" && photo.kind !== "keep") {
        let photoRes: Response;
        if (photo.kind === "file") {
          const multipart = new FormData();
          multipart.append("photo", photo.file);
          photoRes = await fetch(`/api/donations/${donationId}/photo`, { method: "PUT", body: multipart });
        } else {
          photoRes = await fetch(`/api/donations/${donationId}/photo`, { method: "DELETE" });
        }
        if (!photoRes.ok) {
          const photoData = await photoRes.json().catch(() => ({}));
          setErrors(fieldErrors(photoData));
          setFormError(fmt(t.donationForm.photoNotSaved, { error: errorText(photoData) }));
          router.refresh();
          return;
        }
      }
      // New donation: success screen. Edit: back to the donation.
      router.push(
        mode === "create" ? `/success?type=donation&id=${data.donation.id}` : `/donations/${data.donation.id}`,
      );
      router.refresh();
    } catch {
      setFormError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  // The date fields depend on the visitor's time zone, so the form renders in the browser only.
  if (!isClient) {
    return <div className="h-224 animate-pulse rounded-2xl bg-surface" aria-hidden />;
  }

  const err = (field: string) => (errors[field] ? "border-danger focus:border-danger" : "");
  const locationError = errors.lat ?? errors.lng;
  // The map pin follows the two coordinate fields (when they hold valid numbers).
  const pinLat = Number(coords.lat);
  const pinLng = Number(coords.lng);
  const pin =
    coords.lat.trim() !== "" &&
    coords.lng.trim() !== "" &&
    Number.isFinite(pinLat) &&
    Number.isFinite(pinLng) &&
    Math.abs(pinLat) <= 90 &&
    Math.abs(pinLng) <= 180
      ? { lat: pinLat, lng: pinLng }
      : null;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form
        onSubmit={onSubmit}
        onChange={(e) => readDraft(e.currentTarget)}
        onInput={(e) => readDraft(e.currentTarget)}
        className="space-y-6"
        noValidate
      >
        {formError && (
          <p role="alert" className={errorBoxClass}>
            {formError}
          </p>
        )}

        <Section n={1} title={t.donationForm.foodType}>
          <fieldset>
            <legend className="sr-only">{t.donationForm.foodType}</legend>
            <div
              className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${errors.foodType ? "rounded-2xl ring-2 ring-danger/40 ring-offset-4" : ""}`}
            >
              {FOOD_TYPES.map((type) => {
                const Icon = FOOD_ICONS[type] ?? UtensilsCrossed;
                const on = foodType === type;
                return (
                  <label
                    key={type}
                    className={`relative flex cursor-pointer flex-col gap-3 rounded-2xl border-2 p-4 transition has-focus-visible:ring-4 has-focus-visible:ring-mint ${
                      on ? "border-primary bg-mint/30" : "border-transparent bg-surface hover:bg-surface-high"
                    }`}
                  >
                    <input
                      type="radio"
                      name="foodType"
                      value={type}
                      checked={on}
                      onChange={() => setFoodType(type)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${on ? "bg-primary text-white" : "bg-white text-secondary"}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="text-sm leading-snug font-semibold text-ink">{f.food(type)}</span>
                    {on && (
                      <span
                        className="absolute inset-e-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white"
                        aria-hidden
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <FieldError message={errors.foodType} />
        </Section>

        <Section n={2} title={t.donationForm.description}>
          <div>
            <label htmlFor="description" className="sr-only">
              {t.donationForm.description}
            </label>
            <textarea
              id="description"
              dir="auto"
              name="description"
              rows={4}
              defaultValue={initial?.description ?? ""}
              placeholder={t.donationForm.descriptionPlaceholder}
              className={`${inputClass} ${err("description")}`}
            />
            <FieldError message={errors.description} />
          </div>
        </Section>

        <Section n={3} title={t.donationForm.sectionAmount}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="quantity" className={labelClass}>
                {t.donationForm.quantity}
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                defaultValue={initial?.quantity ?? ""}
                className={`${inputClass} ${err("quantity")}`}
              />
              <FieldError message={errors.quantity} />
            </div>
            <div>
              <label htmlFor="unit" className={labelClass}>
                {t.donationForm.unit}
              </label>
              <select
                id="unit"
                name="unit"
                defaultValue={initial?.unit ?? ""}
                className={`${inputClass} ${err("unit")}`}
              >
                <option value="" disabled>
                  {t.donationForm.chooseUnit}
                </option>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {f.unitName(unit)}
                  </option>
                ))}
              </select>
              <FieldError message={errors.unit} />
            </div>
          </div>
        </Section>

        <Section
          n={4}
          title={
            <>
              {t.donationForm.photo} <span className="text-sm font-normal text-muted">{t.common.optional}</span>
            </>
          }
        >
          <PhotoPicker
            existing={initial?.imageFile ?? null}
            foodType={foodType}
            value={photo}
            onChange={(choice) => {
              setPhoto(choice);
              setErrors((e) => ({ ...e, photo: "" }));
            }}
            serverError={errors.photo || undefined}
          />
        </Section>

        <Section n={5} title={t.donationForm.sectionWhen}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pickupStart" className={labelClass}>
                {t.donationForm.pickupFrom}
              </label>
              <input
                id="pickupStart"
                name="pickupStart"
                type="datetime-local"
                defaultValue={toLocalInput(initial?.pickupStart)}
                className={`${inputClass} ${err("pickupStart")}`}
              />
              <FieldError message={errors.pickupStart} />
            </div>
            <div>
              <label htmlFor="pickupEnd" className={labelClass}>
                {t.donationForm.pickupUntil}
              </label>
              <input
                id="pickupEnd"
                name="pickupEnd"
                type="datetime-local"
                defaultValue={toLocalInput(initial?.pickupEnd)}
                className={`${inputClass} ${err("pickupEnd")}`}
              />
              <FieldError message={errors.pickupEnd} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="expiryTime" className={labelClass}>
                {t.donationForm.expiresAt}
              </label>
              <input
                id="expiryTime"
                name="expiryTime"
                type="datetime-local"
                defaultValue={toLocalInput(initial?.expiryTime)}
                className={`${inputClass} ${err("expiryTime")}`}
              />
              <FieldError message={errors.expiryTime} />
            </div>
          </div>
          <p className="text-xs text-muted">{t.donationForm.timeHint}</p>
        </Section>

        <Section
          n={6}
          title={t.donationForm.sectionWhere}
          aside={
            <button
              type="button"
              onClick={shareMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-1.5 text-xs font-semibold text-secondary hover:bg-surface-high hover:text-primary disabled:opacity-60"
            >
              <LocateFixed className="h-4 w-4" aria-hidden />
              {locating ? t.donationForm.gettingLocation : t.donationForm.useLocation}
            </button>
          }
        >
          <div>
            <label htmlFor="address" className={labelClass}>
              {t.donationForm.pickupAddress}
            </label>
            <input
              id="address"
              name="address"
              autoComplete="street-address"
              defaultValue={initial?.address ?? ""}
              className={`${inputClass} ${err("address")}`}
            />
            <FieldError message={errors.address} />
          </div>
          {locationMessage && (
            <p role="status" className="text-xs text-muted">
              {locationMessage}
            </p>
          )}

          <div className={locationError ? "rounded-2xl ring-2 ring-danger/40 ring-offset-4" : ""}>
            <p className="mb-2 text-xs text-muted">{t.map.pickHint}</p>
            <div className="h-64 overflow-hidden rounded-2xl sm:h-80">
              <LocationPickerLazy
                value={pin}
                onChange={(p) => {
                  setCoords({ lat: String(p.lat), lng: String(p.lng) });
                  setLocationMessage(null);
                }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lat" className="mb-1 block text-xs text-muted">
                  {t.donationForm.latitude}
                </label>
                <input
                  id="lat"
                  dir="ltr"
                  inputMode="decimal"
                  value={coords.lat}
                  onChange={(e) => setCoords((c) => ({ ...c, lat: e.target.value }))}
                  placeholder="30.0444"
                  className={`${inputClass} min-h-11 py-2 text-sm`}
                />
              </div>
              <div>
                <label htmlFor="lng" className="mb-1 block text-xs text-muted">
                  {t.donationForm.longitude}
                </label>
                <input
                  id="lng"
                  dir="ltr"
                  inputMode="decimal"
                  value={coords.lng}
                  onChange={(e) => setCoords((c) => ({ ...c, lng: e.target.value }))}
                  placeholder="31.2357"
                  className={`${inputClass} min-h-11 py-2 text-sm`}
                />
              </div>
            </div>
            {locationError && <FieldError message={t.donationForm.locationRequired} />}
          </div>
        </Section>

        <Section
          n={7}
          title={
            <>
              {t.donationForm.notes} <span className="text-sm font-normal text-muted">{t.common.optional}</span>
            </>
          }
        >
          <div>
            <label htmlFor="notes" className="sr-only">
              {t.donationForm.notes}
            </label>
            <textarea
              id="notes"
              dir="auto"
              name="notes"
              rows={2}
              defaultValue={initial?.notes ?? ""}
              placeholder={t.donationForm.notesPlaceholder}
              className={`${inputClass} ${err("notes")}`}
            />
            <FieldError message={errors.notes} />
          </div>
        </Section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Link href={mode === "create" ? "/dashboard" : `/donations/${donationId}`} className={button("ghost", "lg")}>
            {t.donationForm.cancel}
          </Link>
          <button type="submit" disabled={pending} className={button("primary", "lg", "sm:min-w-60")}>
            <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
            {pending ? t.donationForm.saving : mode === "create" ? t.donationForm.publish : t.donationForm.save}
          </button>
        </div>
      </form>

      <aside className="max-lg:order-first max-lg:hidden">
        <DonationPreview
          draft={{ ...draft, foodType }}
          photo={photo}
          existingPhoto={initial?.imageFile ?? null}
          donorName={donorName}
        />
      </aside>
    </div>
  );
}
