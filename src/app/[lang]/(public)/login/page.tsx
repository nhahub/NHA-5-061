// /login: the login form next to the brand panel (shared AuthLayout).
import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { getI18n, pageTitle } from "@/i18n/server";
import { LoginForm } from "./LoginForm";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("login") };
}

/** The page: the login form in the auth layout. */
export default async function LoginPage() {
  const { t } = await getI18n();
  return (
    <AuthLayout mode="login" title={t.login.title} subtitle={t.login.subtitle}>
      <LoginForm />
    </AuthLayout>
  );
}
