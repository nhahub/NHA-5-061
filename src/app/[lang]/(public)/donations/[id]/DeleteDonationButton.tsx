"use client";

// Asks for confirmation, calls DELETE /api/donations/[id], and shows the API's error if any.
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** "Delete" for the owner: asks first, deletes, then goes back to the dashboard. */
export function DeleteDonationButton({ donationId }: { donationId: number }) {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm(t.donation.deleteConfirm)) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/donations/${donationId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(errorText(data));
        return;
      }
      router.push("/donations");
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={onDelete} disabled={pending} className={button("danger", "md", "w-full")}>
        <Trash2 className="h-4 w-4" aria-hidden />
        {pending ? t.donation.deleting : t.donation.delete}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
