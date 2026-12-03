// Logged-in pages (dashboard, reservations, notifications, profile, admin, add/edit donation,
// success): the app shell with a sidebar. Each page still checks the session and the role.
import { AppShell } from "@/components/shell/AppShell";

/** Puts every logged-in page inside the app shell. */
export default function AppLayout({ children }: LayoutProps<"/[lang]">) {
  return <AppShell>{children}</AppShell>;
}
