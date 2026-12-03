// A bar under the top navigation for logged-in users whose email isn't confirmed yet:
// what they can't do, a link to enter the code, and "Resend code".
// Server part reads the user; nothing renders for everyone else.
import { getCurrentUser } from "@/lib/auth";
import { resendWaitSeconds } from "@/lib/email-codes";
import { VerifyBannerView } from "@/components/VerifyBannerView";

/** The "confirm your email" bar (only for logged-in users who haven't confirmed yet). */
export async function VerifyBanner() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || user.emailVerifiedAt) return null;
  return <VerifyBannerView initialWait={await resendWaitSeconds(user.id, "verify")} />;
}
