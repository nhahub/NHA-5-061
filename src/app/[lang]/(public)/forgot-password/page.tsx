// /forgot-password: get a 6-digit code by email and choose a new password (same layout as /login).
import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { getI18n, pageTitle } from "@/i18n/server";
import { ForgotForm } from "./ForgotForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("forgotPassword") };
}

/** The page: the forgot-password form in the auth layout. */
export default async function ForgotPasswordPage() {
  const { t } = await getI18n();
  return (
    <AuthLayout mode="forgot" title={t.forgot.title} subtitle={t.forgot.subtitle}>
      <ForgotForm />
    </AuthLayout>
  );
}
