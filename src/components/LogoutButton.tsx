"use client";

// Log out: calls the logout API, then goes home and refreshes so the navbar shows "Log in" again.
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

/** Log out logic, shared by every logout button: `logout()` and `pending` (true while it runs). */
export function useLogout() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
    setPending(false);
  }
  return { logout, pending };
}

/** A "Log out" button with an icon. */
export function LogoutButton({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { logout, pending } = useLogout();
  return (
    <button type="button" onClick={logout} disabled={pending} className={className}>
      <LogOut className="h-4 w-4" aria-hidden />
      {pending ? t.nav.loggingOut : t.nav.logOut}
    </button>
  );
}
