"use client";

// Phones and tablets: a menu button that opens a side panel. A modal <dialog> gives focus
// trapping, Escape to close and an inert page behind it for free. The panel sits on the
// end side (right in English, left in Arabic). Dark green, like the app sidebar.
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { useI18n } from "@/i18n/client";

/** The menu button and the side panel it opens. */
export function Drawer({
  children,
  footer,
  buttonClassName = "",
}: {
  /** Panel content; call `close` after a link is clicked. */
  children: (close: () => void) => React.ReactNode;
  footer?: (close: () => void) => React.ReactNode;
  buttonClassName?: string;
}) {
  const { t } = useI18n();
  // The <dialog> element, kept in state (not a ref) because `close` is handed to the content.
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const close = () => dialog?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog?.showModal()}
        aria-label={t.nav.openMenu}
        aria-haspopup="dialog"
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-primary transition-colors hover:bg-surface ${buttonClassName}`}
      >
        <Menu className="h-6 w-6" aria-hidden />
      </button>

      <dialog
        ref={setDialog}
        aria-label={t.nav.mainMenu}
        // Click on the dimmed backdrop (outside the panel) closes it.
        onClick={(e) => e.target === dialog && close()}
        className="fixed inset-y-0 inset-s-auto inset-e-0 m-0 h-dvh max-h-none w-88 max-w-[88vw] bg-primary p-0 text-white shadow-modal backdrop:bg-primary/40 backdrop:backdrop-blur-[2px] open:flex open:flex-col"
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <Link href="/" onClick={close} aria-label={t.common.brand}>
            <Logo name={t.common.brand} sub={t.common.brandAlt} tone="light" />
          </Link>
          <button
            type="button"
            onClick={close}
            autoFocus // the dialog focuses this first (not the logo link)
            aria-label={t.nav.closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children(close)}</div>
        {footer && <div className="shrink-0 border-t border-white/10 px-4 py-3">{footer(close)}</div>}
      </dialog>
    </>
  );
}
