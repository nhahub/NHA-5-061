"use client";

// Password field with a show/hide button (eye icon). With `meter`, a 3-part bar under it
// shows how strong the typed password is. Only a hint: the server checks the real rule
// (at least 8 characters).
import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { inputClass } from "@/components/form-styles";
import { fmt } from "@/i18n/core";
import { useI18n } from "@/i18n/client";

/** How strong a password looks. */
type Level = "weak" | "fair" | "good" | "strong";

/** <8 chars: weak. Then one point per kind of character (letters, digits, symbols); 12+ chars adds one. */
function strengthOf(password: string): { level: Level; bars: number } {
  if (password.length < 8) return { level: "weak", bars: password ? 1 : 0 };
  const kinds = [/[a-z؀-ۿ]/i, /\d/, /[^a-z\d؀-ۿ\s]/i].filter((r) => r.test(password)).length;
  const score = kinds + (password.length >= 12 ? 1 : 0);
  if (score >= 3) return { level: "strong", bars: 3 };
  if (score === 2) return { level: "good", bars: 2 };
  return { level: "fair", bars: 1 };
}

/** A password box with an eye button to show/hide it, and an optional strength bar. */
export function PasswordInput({
  id,
  name,
  autoComplete,
  placeholder,
  meter = false,
  describedBy,
}: {
  id: string;
  name: string;
  autoComplete: "current-password" | "new-password";
  placeholder?: string;
  meter?: boolean;
  describedBy?: string;
}) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const meterId = useId();
  const { level, bars } = strengthOf(value);
  const barColor = level === "weak" ? "bg-danger" : level === "fair" ? "bg-accent" : "bg-secondary";

  return (
    <>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={meter ? 8 : undefined}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby={[describedBy, meter && value ? meterId : null].filter(Boolean).join(" ") || undefined}
          className={`${inputClass} pe-12`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          aria-pressed={visible}
          className="absolute inset-e-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-high hover:text-primary"
        >
          {visible ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
      {meter && value && (
        <div className="mt-2.5 flex items-center gap-2">
          <div className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden>
            {[1, 2, 3].map((i) => (
              <span key={i} className={`h-1 rounded-full ${i <= bars ? barColor : "bg-surface-high"}`} />
            ))}
          </div>
          <span id={meterId} className={`text-xs font-medium ${level === "weak" ? "text-danger" : "text-secondary"}`}>
            <span className="sr-only">{fmt(t.auth.strengthLabel, { level: "" })}</span>
            {t.auth.strength[level]}
          </span>
        </div>
      )}
    </>
  );
}
