// Footer of the public pages: brand + tagline + language, link columns, a closing line.
// Static (no cookies), so it is prerendered for each language.
import Link from "next/link";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import { getI18n } from "@/i18n/server";

/** The footer shown at the bottom of every public page. */
export async function Footer() {
  const { t } = await getI18n();
  const f = t.home.footer;

  const columns = [
    {
      title: f.platform,
      links: [
        { href: "/donations", label: t.nav.browseFood },
        { href: "/donations?view=map", label: f.mapView },
        { href: "/impact", label: t.nav.impact },
        { href: "/#how-it-works", label: t.nav.howItWorks },
      ],
    },
    {
      title: f.getInvolved,
      links: [
        { href: "/register", label: f.donate },
        { href: "/register", label: f.findFood },
        { href: "/login", label: t.nav.logIn },
      ],
    },
  ];

  return (
    <footer className="mt-auto bg-primary text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label={t.common.brand} className="inline-block rounded-xl">
            <Logo name={t.common.brand} sub={t.common.brandAlt} tone="light" />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">{t.home.footerTagline}</p>
          <LanguageToggle tone="light" className="-ms-3 mt-5" />
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-semibold text-mint">{col.title}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className="text-white/75 transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-xs text-white/55">{f.made}</Container>
      </div>
    </footer>
  );
}
