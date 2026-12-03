"use client";

// "Reserve now" for receivers: POST /api/reservations, then show the success screen.
import { HandHeart } from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** The "Reserve now" button (shows the API's error if the food was just taken). */
export function ReserveButton({ donationId }: { donationId: number }) {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reserve() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donationId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(errorText(data));
        router.refresh(); // e.g. someone else just reserved it: show the new state
        return;
      }
      router.push(`/success?type=reservation&id=${data.reservation.id}`);
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={reserve} disabled={pending} className={button("primary", "lg", "w-full")}>
        <HandHeart className="h-5 w-5" aria-hidden />
        {pending ? t.donation.reserving : t.donation.reserveNow}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <p className="mt-3 text-center text-xs leading-relaxed text-muted">{t.donation.reserveHint}</p>
    </div>
  );
}
