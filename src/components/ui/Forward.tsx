// The arrow after "see all" / "continue" links. Mirrored in Arabic, so it always points forward
// (right in English, left in Arabic). Decorative: the link text already says where it goes.
import { ArrowRight } from "lucide-react";

/** Forward arrow icon. `className` sets its size (16px by default). */
export function Forward({ className = "h-4 w-4" }: { className?: string }) {
  return <ArrowRight className={`${className} rtl:-scale-x-100`} aria-hidden />;
}
