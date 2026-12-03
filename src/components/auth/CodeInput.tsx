// The 6-digit code field: big, centered, digits only, left-to-right in both languages,
// and "one-time-code" so phones offer the code from the email/SMS automatically.
import { inputClass } from "@/components/form-styles";

/** The label and the 6-digit code box (the form reads it by its name, "code"). */
export function CodeInput({ id, label, describedBy }: { id: string; label: string; describedBy?: string }) {
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        name="code"
        dir="ltr"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={6}
        required
        aria-describedby={describedBy}
        placeholder="••••••"
        className={`${inputClass} text-center font-heading text-3xl font-semibold tracking-[0.5em] placeholder:tracking-[0.5em]`}
      />
    </>
  );
}
