// /admin: admins only (checked here on the server, and again in every /api/admin route).
// Counters at the top, then two tabs: Users (?tab=users) and Donations (?tab=donations).
// Search/filter forms are plain GET forms, so the filters live in the URL.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Package, Search, ShieldAlert, Users, CalendarCheck } from "lucide-react";
import { inputClass } from "@/components/form-styles";
import { button } from "@/components/ui/button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { card, eyebrow } from "@/components/ui/styles";
import { Tabs } from "@/components/ui/Tabs";
import { DonationPhoto } from "@/components/DonationPhoto";
import { StatusBadge } from "@/components/StatusBadge";
import { fmt, plural } from "@/i18n/core";
import { getI18n, pageTitle } from "@/i18n/server";
import {
  DONATION_STATUSES,
  adminDonationsQuery,
  adminUsersQuery,
  getAdminCounters,
  listAllDonations,
  listUsers,
} from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth";
import { ROLES } from "@/lib/validation";
import { AdminDonationActions, AdminUserActions } from "./AdminActions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: await pageTitle("admin") };
}

/** The page's ?tab=&q=&role=&status= values, as Next passes them. */
type SearchParams = PageProps<"/[lang]/admin">["searchParams"];
/** The same values once read. */
type Query = Awaited<SearchParams>;
/** A query value as one trimmed string (undefined if empty or missing). */
const one = (v: string | string[] | undefined) => {
  const s = (Array.isArray(v) ? v[0] : v)?.trim();
  return s ? s : undefined;
};

/** The page: everything inside waits for the database behind <Suspense>. */
export default function AdminPage({ searchParams }: PageProps<"/[lang]/admin">) {
  return (
    <main className="flex-1 pb-16">
      <Suspense fallback={<div className="h-96 animate-pulse bg-surface" />}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

/** Checks the user is an admin, then shows the counters and the chosen tab. */
async function Admin({ searchParams }: { searchParams: SearchParams }) {
  const [{ t }, user, query] = await Promise.all([getI18n(), getCurrentUser(), searchParams]);
  if (!user) redirect("/login");
  if (user.role !== "admin") {
    return (
      <Container className="pt-10">
        {/* h1 for the page; EmptyState's own heading is h2 */}
        <h1 className="sr-only">{t.admin.forbiddenTitle}</h1>
        <EmptyState icon={ShieldAlert} title={t.admin.forbiddenTitle} text={t.admin.forbiddenText} />
      </Container>
    );
  }

  const tab = one(query.tab) === "donations" ? "donations" : "users";
  const [{ f }, counters] = await Promise.all([getI18n(), getAdminCounters()]);
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

  return (
    <>
      <Container className="pt-8 sm:pt-10">
        <p className={eyebrow}>{t.admin.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{t.admin.title}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t.admin.subtitle}</p>
      </Container>
      <Container className="pt-8">
        <Counters counters={counters} />
        <Tabs
          className="mt-8"
          label={t.admin.tabsLabel}
          tabs={[
            {
              href: "/admin?tab=users",
              label: t.admin.users,
              active: tab === "users",
              count: f.number(sum(counters.users)),
            },
            {
              href: "/admin?tab=donations",
              label: t.admin.donations,
              active: tab === "donations",
              count: f.number(sum(counters.donations)),
            },
          ]}
        />
        {tab === "users" ? <UsersTab adminId={user.id} query={query} /> : <DonationsTab query={query} />}
      </Container>
    </>
  );
}

// ---------- counters

const DOTS = ["bg-primary", "bg-mint-ink/60", "bg-accent", "bg-subtle", "bg-danger"];

/** The three totals cards at the top (users, donations, reservations), with a line per status. */
async function Counters({ counters: c }: { counters: Awaited<ReturnType<typeof getAdminCounters>> }) {
  const { t, f } = await getI18n();
  const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

  const groups = [
    {
      title: t.admin.users,
      icon: Users,
      total: sum(c.users),
      rows: Object.entries(c.users).map(([k, n]) => [t.roles[k as keyof typeof t.roles], n] as const),
    },
    {
      title: t.admin.donations,
      icon: Package,
      total: sum(c.donations),
      rows: Object.entries(c.donations).map(([k, n]) => [f.status(k), n] as const),
    },
    {
      title: t.admin.reservations,
      icon: CalendarCheck,
      total: sum(c.reservations),
      rows: Object.entries(c.reservations).map(([k, n]) => [f.status(k), n] as const),
    },
  ];

  return (
    <section aria-label={t.admin.countersLabel} className="grid gap-4 md:grid-cols-3">
      {groups.map((g) => (
        <div key={g.title} className={`${card} p-6`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold tracking-[0.08em] text-muted uppercase">{g.title}</h2>
              <p className="mt-2 font-heading text-4xl font-semibold tracking-tight text-ink">{f.number(g.total)}</p>
              <p className="sr-only">{fmt(t.admin.total, { count: f.number(g.total) })}</p>
            </div>
            <span
              className="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-primary"
              aria-hidden
            >
              <g.icon className="h-5 w-5" />
            </span>
          </div>
          <dl className="mt-5 space-y-2 text-sm">
            {g.rows.map(([label, n], i) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted">
                  <span className={`h-2 w-2 rounded-full ${DOTS[i % DOTS.length]}`} aria-hidden />
                  <span className="first-letter:uppercase">{label}</span>
                </dt>
                <dd className="font-semibold text-ink">{f.number(n)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}

// ---------- users tab

async function UsersTab({ adminId, query }: { adminId: number; query: Query }) {
  const { t, f, locale } = await getI18n();
  const parsed = adminUsersQuery.safeParse({ q: one(query.q), role: one(query.role) });
  const filters = parsed.success ? parsed.data : {};
  const users = await listUsers(filters);

  return (
    <section className="mt-6">
      <form method="get" action="/admin" className={`mt-6 grid gap-2.5 ${card} p-3 sm:grid-cols-[2fr_1fr_auto]`}>
        <input type="hidden" name="tab" value="users" />
        <input
          name="q"
          type="search"
          defaultValue={filters.q ?? ""}
          placeholder={t.admin.searchUsers}
          aria-label={t.admin.searchUsers}
          className={inputClass}
        />
        <select name="role" defaultValue={filters.role ?? ""} aria-label={t.profile.role} className={inputClass}>
          <option value="">{t.admin.allRoles}</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {t.roles[r]}
            </option>
          ))}
        </select>
        <button type="submit" className={button("primary", "md")}>
          <Search className="h-4 w-4" aria-hidden />
          {t.admin.search}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">{plural(locale, t.admin.results, users.length)}</p>

      {users.length === 0 ? (
        <p className="mt-3 rounded-[20px] border border-dashed border-forest/20 bg-white/60 px-6 py-10 text-center text-muted">
          {t.admin.noUsers}
        </p>
      ) : (
        <div className={`relative mt-3 overflow-x-auto ${card}`}>
          <table className="w-full min-w-176 text-sm">
            <thead>
              <tr className="border-b border-line text-start text-[11px] tracking-[0.08em] text-muted uppercase">
                <th scope="col" className="px-5 py-3 text-start font-semibold">
                  {t.admin.columns.user}
                </th>
                <th scope="col" className="px-5 py-3 text-start font-semibold">
                  {t.admin.columns.email}
                </th>
                <th scope="col" className="px-5 py-3 text-start font-semibold">
                  {t.admin.columns.role}
                </th>
                <th scope="col" className="px-5 py-3 text-start font-semibold">
                  {t.admin.columns.status}
                </th>
                <th scope="col" className="px-5 py-3 text-start font-semibold">
                  {t.admin.columns.joined}
                </th>
                <th scope="col" className="px-5 py-3 text-end font-semibold">
                  <span className="sr-only">{t.admin.columns.actions}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-cream">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${
                          u.role === "admin"
                            ? "bg-ink text-white"
                            : u.role === "donor"
                              ? "bg-primary text-mint"
                              : "bg-accent-soft text-accent-ink"
                        }`}
                      >
                        {u.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0">
                        <Link href={`/users/${u.id}`} className="font-semibold text-ink hover:underline">
                          <bdi>{u.name}</bdi>
                        </Link>
                        {u.id === adminId && <span className="ms-1.5 text-xs text-muted">{t.admin.you}</span>}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-muted">
                    <bdi dir="ltr">{u.email}</bdi>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted first-letter:uppercase">
                      {t.roles[u.role]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-muted">{f.date(u.createdAt)}</td>
                  <td className="px-5 py-3.5 text-end">
                    {u.id !== adminId && <AdminUserActions userId={u.id} name={u.name} status={u.status} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ---------- donations tab

async function DonationsTab({ query }: { query: Query }) {
  const { t, f, locale } = await getI18n();
  const parsed = adminDonationsQuery.safeParse({ q: one(query.q), status: one(query.status) });
  const filters = parsed.success ? parsed.data : {};
  const donations = await listAllDonations(filters);
  const now = new Date();

  return (
    <section className="mt-6">
      <form method="get" action="/admin" className={`mt-6 grid gap-2.5 ${card} p-3 sm:grid-cols-[2fr_1fr_auto]`}>
        <input type="hidden" name="tab" value="donations" />
        <input
          name="q"
          type="search"
          defaultValue={filters.q ?? ""}
          placeholder={t.admin.searchDonations}
          aria-label={t.admin.searchDonations}
          className={inputClass}
        />
        <select
          name="status"
          defaultValue={filters.status ?? ""}
          aria-label={t.admin.allStatuses}
          className={inputClass}
        >
          <option value="">{t.admin.allStatuses}</option>
          {DONATION_STATUSES.map((s) => (
            <option key={s} value={s}>
              {f.status(s)}
            </option>
          ))}
        </select>
        <button type="submit" className={button("primary", "md")}>
          <Search className="h-4 w-4" aria-hidden />
          {t.admin.search}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">{plural(locale, t.admin.results, donations.length)}</p>

      {donations.length === 0 ? (
        <p className="mt-3 rounded-[20px] border border-dashed border-forest/20 bg-white/60 px-6 py-10 text-center text-muted">
          {t.admin.noDonations}
        </p>
      ) : (
        <ul className={`mt-3 divide-y divide-line overflow-hidden ${card}`}>
          {donations.map((d) => (
            <li key={d.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 gap-3">
                <DonationPhoto
                  imageFile={d.imageFile}
                  foodType={d.foodType}
                  alt=""
                  className="h-16 w-16 shrink-0 rounded-xl"
                  iconClass="text-2xl"
                  size="thumb"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <Link href={`/donations/${d.id}`} className="font-semibold text-primary hover:underline">
                      {f.quantity(d.quantity, d.unit)} · {f.food(d.foodType)}
                    </Link>
                    <StatusBadge status={d.status} />
                  </p>
                  {/* dir="auto": the text keeps its own direction (so "…" lands at its end); rtl:text-right ltr:text-left still lines it up with an Arabic page */}
                  <p dir="auto" className="mt-0.5 line-clamp-1 text-sm text-muted ltr:text-left rtl:text-right">
                    {d.description}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {fmt(t.admin.donor, { name: d.donor.name })} · {f.timeAgo(d.createdAt, now)}
                  </p>
                </div>
              </div>
              <AdminDonationActions donationId={d.id} status={d.status} hasActiveReservation={d.hasActiveReservation} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
