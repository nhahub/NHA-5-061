"use client";

// A button that asks first, in a small modal (design: the admin "Remove surplus donation?" box)
// instead of the browser's confirm() popup. onConfirm runs only after "Yes".
// A modal <dialog> gives focus trapping, Escape to close and an inert page behind it.
import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { button } from "@/components/ui/button";

/** A button that opens a "Are you sure?" box; `onConfirm` runs only after "Yes". */
export function ConfirmButton({
  children,
  className,
  disabled,
  title,
  text,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: {
  children: React.ReactNode; // the trigger button's content
  className: string;
  disabled?: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
}) {
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const close = () => dialog?.close();

  return (
    <>
      <button type="button" disabled={disabled} onClick={() => dialog?.showModal()} className={className}>
        {children}
      </button>
      <dialog
        ref={setDialog}
        aria-label={title}
        onClick={(e) => e.target === dialog && close()}
        className="m-auto w-112 max-w-[calc(100vw-2rem)] rounded-[28px] bg-white p-0 text-start text-ink shadow-modal backdrop:bg-primary/40 backdrop:backdrop-blur-sm"
      >
        <div className="p-6 sm:p-7">
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger"
              aria-hidden
            >
              <TriangleAlert className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={close} autoFocus className={button("ghost", "md", "bg-surface")}>
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                close();
                onConfirm();
              }}
              className={button("dangerSolid", "md")}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
