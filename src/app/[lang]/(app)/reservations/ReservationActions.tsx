"use client";

// The buttons on a reservation card. Which ones show depends on role and status:
//   donor:    pending -> Confirm, Cancel     confirmed -> Mark as picked up, Cancel
//   receiver: pending/confirmed -> Cancel
import { Check, PackageCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** What a button does to the reservation. */
type Action = "confirm" | "complete" | "cancel";

/** The buttons, and the API call when one is clicked. */
export function ReservationActions({
  reservationId,
  status,
  myRole,
}: {
  reservationId: number;
  status: string;
  myRole: "donor" | "receiver";
}) {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  const actions: Action[] =
    myRole === "donor"
      ? status === "pending"
        ? ["confirm", "cancel"]
        : status === "confirmed"
          ? ["complete", "cancel"]
          : []
      : status === "pending" || status === "confirmed"
        ? ["cancel"]
        : [];

  if (actions.length === 0) return null;

  async function run(action: Action) {
    if (action === "cancel" && !window.confirm(t.reservations.cancelConfirm)) return;
    setPending(action);
    setError(null);
    try {
      const res = await fetch(`/api/reservations/${reservationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(errorText(data));
      }
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(null);
    }
  }

  const labels: Record<Action, string> = {
    confirm: t.reservations.confirm,
    complete: t.reservations.complete,
    cancel: t.reservations.cancel,
  };
  const styles: Record<Action, string> = {
    confirm: button("primary", "sm"),
    complete: button("primary", "sm"),
    cancel: button("danger", "sm"),
  };
  const icons: Record<Action, React.ComponentType<{ className?: string }>> = {
    confirm: Check,
    complete: PackageCheck,
    cancel: X,
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const Icon = icons[action];
          return (
            <button
              key={action}
              type="button"
              onClick={() => run(action)}
              disabled={pending !== null}
              className={styles[action]}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {pending === action ? t.reservations.saving : labels[action]}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
