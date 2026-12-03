// /donations/new: donors only. Logged-out visitors are sent to /login;
// receivers/admins see a short explanation instead of the form.
import type { Metadata } from "next";
import { MailWarning, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DonationForm } from "@/components/DonationForm";
import { fmt } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("newDonation") };
}

/** The page frame; the form part waits for the login check. */
export default async function NewDonationPage() {
  const { t } = await getI18n();

  return (
    <main className="flex-1 pb-16">
      <Container className="pt-8 sm:pt-10">
        <header className="mb-8">
          <p className="text-[11px] font-semibold tracking-widest text-secondary uppercase">{t.donationForm.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.donationForm.newTitle}</h1>
          <p className="mt-2 max-w-2xl text-muted">{t.donationForm.newSubtitle}</p>
        </header>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
          <DonorOnly />
        </Suspense>
      </Container>
    </main>
  );
}

/** The form for donors; a short explanation for everyone else. */
async function DonorOnly() {
  const [{ t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login");

  if (user.role !== "donor") {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t.donationForm.onlyDonorsTitle}
        text={fmt(t.donationForm.onlyDonorsText, { role: t.roles[user.role] })}
        action={
          <Link href="/donations" className={button("primary", "md")}>
            {t.donationForm.browse}
          </Link>
        }
      />
    );
  }

  // a confirmed email is needed to post (the API checks it too)
  if (!user.emailVerifiedAt) {
    return (
      <EmptyState
        icon={MailWarning}
        title={t.verify.blockedTitle}
        text={t.verify.blockedText}
        action={
          <Link href="/verify-email" className={button("primary", "md")}>
            {t.verify.bannerCta}
          </Link>
        }
      />
    );
  }

  return <DonationForm mode="create" donorName={user.name} />;
}
