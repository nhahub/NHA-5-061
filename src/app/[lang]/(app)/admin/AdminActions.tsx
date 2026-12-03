"use client";

// Admin buttons. Suspend / take down / delete ask first (ConfirmButton modal), then call the
// admin API and refresh the page (so the list and the counters show the change).
import { ShieldOff, ShieldCheck, Trash2, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";

/** Shared: run one request with pending + error state. */
function useAdminRequest() {
  const router = useRouter();
  const { t, errorText } = useI18n();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, url: string, init: RequestInit) {
    setPending(key);
    setError(null);
    try {
      const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" } });
      if (!res.ok) setError(errorText(await res.json().catch(() => ({}))));
      router.refresh();
    } catch {
      setError(t.common.networkError);
    } finally {
      setPending(null);
    }
  }
  return { pending, error, run };
}

/** Suspend / re-activate button for one user (after a confirmation box). */
export function AdminUserActions({ userId, name, status }: { userId: number; name: string; status: string }) {
  const { t } = useI18n();
  const { pending, error, run } = useAdminRequest();
  const suspended = status === "suspended";

  const setStatus = (status: "active" | "suspended") =>
    run("status", `/api/admin/users/${userId}`, { method: "PATCH", body: JSON.stringify({ status }) });

  return (
    <div className="sm:text-end">
      {suspended ? (
        <button
          type="button"
          onClick={() => setStatus("active")}
          disabled={pending !== null}
          className={button("primary", "sm")}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {pending ? t.admin.saving : t.admin.activate}
        </button>
      ) : (
        <ConfirmButton
          className={button("danger", "sm")}
          disabled={pending !== null}
          title={t.admin.suspendTitle}
          text={fmt(t.admin.suspendConfirm, { name })}
          confirmLabel={t.admin.suspend}
          cancelLabel={t.admin.cancel}
          onConfirm={() => setStatus("suspended")}
        >
          <ShieldOff className="h-4 w-4" aria-hidden />
          {pending ? t.admin.saving : t.admin.suspend}
        </ConfirmButton>
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Take down / delete buttons for one donation (after a confirmation box). */
export function AdminDonationActions({
  donationId,
  status,
  hasActiveReservation,
}: {
  donationId: number;
  status: string;
  hasActiveReservation: boolean;
}) {
  const { t } = useI18n();
  const { pending, error, run } = useAdminRequest();
  const canDelete = !hasActiveReservation && status !== "reserved";

  return (
    <div className="flex max-w-full flex-col items-start gap-1 sm:items-end">
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {status !== "removed" && (
          <ConfirmButton
            className={button("danger", "sm")}
            disabled={pending !== null}
            title={t.admin.removeTitle}
            text={t.admin.removeConfirm}
            confirmLabel={t.admin.remove}
            cancelLabel={t.admin.cancel}
            onConfirm={() =>
              run("remove", `/api/admin/donations/${donationId}`, {
                method: "PATCH",
                body: JSON.stringify({ action: "remove" }),
              })
            }
          >
            <EyeOff className="h-4 w-4" aria-hidden />
            {pending === "remove" ? t.admin.saving : t.admin.remove}
          </ConfirmButton>
        )}
        {canDelete && (
          <ConfirmButton
            className={button("dangerSolid", "sm")}
            disabled={pending !== null}
            title={t.admin.deleteTitle}
            text={t.admin.deleteConfirm}
            confirmLabel={t.admin.delete}
            cancelLabel={t.admin.cancel}
            onConfirm={() => run("delete", `/api/admin/donations/${donationId}`, { method: "DELETE" })}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            {pending === "delete" ? t.admin.saving : t.admin.delete}
          </ConfirmButton>
        )}
      </div>
      {!canDelete && <p className="text-xs text-muted">{t.admin.deleteBlocked}</p>}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
