// Shared layout for /login and /register (design: food_rescue_login_register).
// Start side (large screens): a photo under a green veil with the three steps and one real,
// live number. End side: a white card with "Sign up / Log in" tabs, the title and the form.
import { PackageCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { getI18n } from "@/i18n/server";
import { getPlatformStats } from "@/lib/stats";

/** The two-sided frame around the login, sign-up and forgot-password forms. */
export async function AuthLayout({
  mode,
  title,
  subtitle,
  children,
}: {
  /** "forgot": the reset-password page (no tab is the current one) */
  mode: "login" | "register" | "forgot";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { t } = await getI18n();
  const tabs = [
    { mode: "register", href: "/register", label: t.auth.signUp },
    { mode: "login", href: "/login", label: t.auth.logIn },
  ] as const;

  return (
    <main className="flex-1 py-8 sm:py-12">
      <Container className="grid items-start gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        {/* ---------- photo panel (large screens) */}
        <aside className="relative isolate hidden min-h-160 overflow-hidden rounded-[28px] p-10 text-white shadow-lift lg:flex lg:flex-col">
          <Image
            src={mode === "register" ? "/images/donor-chef.webp" : "/images/receivers-kitchen.webp"}
            alt=""
            fill
            sizes="40vw"
            className="-z-20 object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-b from-primary/80 via-primary/85 to-primary"
          />

          <p className="glass-dark inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold tracking-widest text-mint uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-mint" aria-hidden />
            {t.home.heroEyebrow}
          </p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight">{t.register.heroTitle}</h2>
          <p className="mt-3 max-w-md text-white/75">{t.register.heroText}</p>

          <ol className="mt-8 flex flex-col gap-3">
            {t.home.steps.map((step, i) => (
              <li key={step.title} className="glass-dark flex gap-4 rounded-2xl p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint font-heading text-lg font-bold text-primary">
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{step.title}</h3>
                  <p className="mt-0.5 text-sm leading-relaxed text-white/75">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-auto pt-8">
            <Suspense fallback={<div className="h-19 rounded-2xl bg-white/10" aria-hidden />}>
              <PanelStat />
            </Suspense>
          </div>
        </aside>

        {/* ---------- the form card */}
        <section className="rounded-[28px] bg-white p-6 shadow-card sm:p-10 lg:p-12">
          <nav aria-label={t.auth.tabs} className="mx-auto grid max-w-sm grid-cols-2 gap-1 rounded-full bg-surface p-1">
            {tabs.map((tab) => (
              <Link
                key={tab.mode}
                href={tab.href}
                aria-current={tab.mode === mode ? "page" : undefined}
                className={`rounded-full py-2 text-center text-sm font-semibold transition-colors ${
                  tab.mode === mode ? "bg-primary text-white shadow-sm" : "text-muted hover:text-primary"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          <h1 className="mt-8 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 mb-8 text-muted">{subtitle}</p>
          {children}
        </section>
      </Container>
    </main>
  );
}

/** One real number, counted live. Hidden if the database can't be read (no made-up numbers). */
async function PanelStat() {
  await connection();
  const { t, f } = await getI18n();
  let completed: number;
  try {
    completed = (await getPlatformStats()).completedPickups;
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
  return (
    <div className="glass-dark flex items-center justify-between gap-4 rounded-2xl p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-primary">
          <PackageCheck className="h-5 w-5" aria-hidden />
        </span>
        <p className="flex flex-col">
          <span className="font-heading text-2xl leading-none font-bold">{f.number(completed)}</span>
          <span className="mt-1 text-[11px] font-semibold tracking-[0.08em] text-white/70 uppercase">
            {t.auth.panelStat}
          </span>
        </p>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-mint">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint motion-reduce:animate-none" aria-hidden />
        {t.home.live}
      </span>
    </div>
  );
}
