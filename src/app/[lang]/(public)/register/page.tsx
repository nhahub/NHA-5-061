// /register: the sign-up form next to the brand panel (shared AuthLayout).
import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { getI18n, pageTitle } from "@/i18n/server";
import { RegisterForm } from "./RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("register") };
}

/** The page: the sign-up form in the auth layout. */
export default async function RegisterPage() {
  const { t } = await getI18n();
  return (
    <AuthLayout mode="register" title={t.register.title} subtitle={t.register.subtitle}>
      <RegisterForm />
    </AuthLayout>
  );
}
