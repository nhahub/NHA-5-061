"use client";

// "Resend code" with a countdown: disabled until the 60-second wait is over.
// Sends POST /api/auth/resend-code; the server checks the same limits again.
import { RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { fmt } from "@/i18n/core";

/** The "Resend code" button; shows the seconds left while it has to wait. */
export function ResendCodeButton({
  initialWait,
  className = "",
  onSent,
}: {
  /** seconds before the first resend is allowed (from the server) */
  initialWait: number;
  className?: string;
  onSent?: () => void;
}) {
  const { t, errorText } = useI18n();
  const [wait, setWait] = useState(initialWait);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setPending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/resend-code", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: errorText(data) });
        if (data.code === "resendTooSoon" && data.params?.seconds) setWait(Number(data.params.seconds));
        return;
      }
      setWait(data.resendIn ?? 60);
      setMessage({ ok: true, text: t.verify.resent });
      onSent?.();
    } catch {
      setMessage({ ok: false, text: t.common.networkError });
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={resend}
        disabled={pending || wait > 0}
        className={`inline-flex items-center gap-1.5 font-semibold underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60 ${className}`}
      >
        <RotateCw className="h-4 w-4" aria-hidden />
        {pending ? t.verify.resending : wait > 0 ? fmt(t.verify.resendIn, { seconds: wait }) : t.verify.resend}
      </button>
      <span role="status" className={`text-sm ${message?.ok ? "text-secondary" : "text-danger"}`}>
        {message?.text}
      </span>
    </span>
  );
}
