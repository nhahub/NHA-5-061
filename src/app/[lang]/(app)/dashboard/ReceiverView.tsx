// The receiver's dashboard: number cards, their active reservations, and food near them (map + list).
import {
  Check,
  MapPin,
  Navigation,
  Phone,
  CalendarCheck,
  Clock,
  MapPinned,
  PackageCheck,
  ShoppingBasket,
} from "lucide-react";
import Link from "next/link";
import { DonationCard } from "@/components/DonationCard";
import { DonationPhoto } from "@/components/DonationPhoto";
import { StatusBadge } from "@/components/StatusBadge";
import { button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { card } from "@/components/ui/styles";
import { fmt } from "@/i18n/core";
import { getI18n } from "@/i18n/server";
import { listDonationsQuery } from "@/lib/donation-rules";
import { NEARBY_KM } from "@/lib/notifications";
import { getReceiverDashboard } from "@/lib/stats";
import { expiresSoon } from "@/i18n/format";
import { ReservationActions } from "../reservations/ReservationActions";
import { NearbyLocation } from "./NearbyLocation";
import { DonationsMapLazy } from "@/components/map/MapLoaders";
import type { DonationMarker } from "@/components/map/DonationsMap";
import { SectionHead, DashStat } from "./shared";
import type { User, SearchParams } from "./shared";

/** The whole receiver dashboard. `query` may hold the browser location (?lat=&lng=). */
export async function ReceiverView({ user, query }: { user: User; query: Awaited<SearchParams> }) {
  const { t, f } = await getI18n();

  // Location: the browser's (put in the URL by <NearbyLocation>), else the saved one, else none.
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const fromUrl = listDonationsQuery.safeParse({ lat: one(query.lat), lng: one(query.lng) });
  let location: { lat: number; lng: number } | null = null;
  let source: "browser" | "saved" | "none" = "none";
  if (fromUrl.success && fromUrl.data.lat !== undefined && fromUrl.data.lng !== undefined) {
    location = { lat: fromUrl.data.lat, lng: fromUrl.data.lng };
    source = "browser";
  } else if (user.lat !== null && user.lng !== null) {
    location = { lat: user.lat, lng: user.lng };
    source = "saved";
  }

  const data = await getReceiverDashboard(user, location);
  const now = new Date();
  const confirmed = data.active.filter((r) => r.status === "confirmed").length;
  const pending = data.active.length - confirmed;
  const markers: DonationMarker[] = data.nearest.map((d) => ({
    id: d.id,
    lat: d.lat,
    lng: d.lng,
    food: f.food(d.foodType),
    quantity: f.quantity(d.quantity, d.unit),
    expires: f.expiresIn(d.expiryTime, now),
    soon: expiresSoon(d.expiryTime, now),
    foodType: d.foodType,
    imageFile: d.imageFile,
  }));

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <DashStat
          tone="dark"
          label={t.dashboard.stats.activeReservations}
          value={f.number(data.activeReservations)}
          icon={CalendarCheck}
          note={
            data.activeReservations > 0 && (
              <span className="text-white/75">
                {fmt(t.dashboard.activeBreakdown, { confirmed: f.number(confirmed), pending: f.number(pending) })}
              </span>
            )
          }
        />
        <DashStat
          label={t.dashboard.stats.completedPickups}
          value={f.number(data.completedPickups)}
          icon={PackageCheck}
        />
        <DashStat
          label={location ? fmt(t.dashboard.stats.nearYou, { km: NEARBY_KM }) : t.dashboard.stats.availableNow}
          value={f.number(data.nearbyCount)}
          icon={MapPinned}
          tone="amber"
        />
      </div>

      {/* my active reservations, with where each one stands */}
      <section aria-labelledby="active-title" className="mt-10">
        <SectionHead
          id="active-title"
          title={t.dashboard.myReservations}
          link={data.active.length > 0 ? { href: "/reservations", label: t.dashboard.viewReservations } : undefined}
        />
        {data.active.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={CalendarCheck}
            title={t.dashboard.noReservationsTitle}
            text={t.dashboard.noReservationsText}
          />
        ) : (
          <ul className="mt-4 grid gap-4 lg:grid-cols-2">
            {data.active.map((r) => {
              const steps = [
                t.dashboard.progress.reserved,
                t.dashboard.progress.confirmed,
                t.dashboard.progress.pickedUp,
              ];
              const reached = r.status === "confirmed" ? 2 : 1; // completed ones are not "active"
              return (
                <li key={r.id} className={`flex flex-col gap-4 p-5 ${card}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint font-heading font-bold text-mint-ink"
                        aria-hidden
                      >
                        {r.otherPerson.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <p className="min-w-0 truncate font-semibold text-ink">
                        <bdi>{r.otherPerson.name}</bdi>
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>

                  <Link href={`/donations/${r.donation.id}`} className="group flex gap-3 rounded-2xl bg-surface p-3">
                    <DonationPhoto
                      imageFile={r.donation.imageFile}
                      foodType={r.donation.foodType}
                      alt=""
                      className="h-14 w-14 shrink-0 rounded-xl"
                      iconClass="text-2xl"
                      size="thumb"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink group-hover:text-secondary">
                        {f.quantityOf(r.donation.quantity, r.donation.unit, r.donation.foodType)}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                        <Clock className="h-4 w-4 shrink-0" aria-hidden />
                        {f.pickupWindow(r.donation.pickupStart, r.donation.pickupEnd)}
                      </p>
                    </div>
                  </Link>

                  {/* progress: reserved -> confirmed -> picked up */}
                  <div>
                    <p className="sr-only">
                      {t.dashboard.progressLabel}: {steps[reached - 1]}
                    </p>
                    <ol aria-hidden className="grid grid-cols-3 gap-2">
                      {steps.map((label, i) => (
                        <li key={label}>
                          <span
                            className={`block h-1.5 rounded-full ${i < reached ? "bg-secondary" : i === reached ? "bg-accent" : "bg-surface-high"}`}
                          />
                          <span
                            className={`mt-1.5 flex items-center gap-1 text-xs ${i < reached ? "font-medium text-secondary" : "text-muted"}`}
                          >
                            {i < reached && <Check className="h-3 w-3" strokeWidth={3} />}
                            {label}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <p className="flex items-start gap-2 text-sm text-muted">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <bdi>{r.donation.address}</bdi>
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${r.donation.lat},${r.donation.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className={button("primary", "sm")}
                    >
                      <Navigation className="h-4 w-4" aria-hidden />
                      {t.donation.getDirections}
                    </a>
                    {r.otherPerson.phone && (
                      <a href={`tel:${r.otherPerson.phone}`} className={button("ghost", "sm", "bg-surface")}>
                        <Phone className="h-4 w-4" aria-hidden />
                        <span dir="ltr">{r.otherPerson.phone}</span>
                        <span className="sr-only">{t.dashboard.callDonor}</span>
                      </a>
                    )}
                    <div className="ms-auto">
                      <ReservationActions reservationId={r.id} status={r.status} myRole="receiver" />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* food near me: map + list */}
      <section aria-labelledby="near-title" className="mt-10">
        <SectionHead
          title={location ? t.dashboard.nearestTitle : t.dashboard.availableTitle}
          link={{ href: "/donations", label: t.dashboard.browseAll }}
          id="near-title"
        />
        <p className="mt-1 text-sm text-muted">{t.dashboard.nearSubtitle}</p>
        <NearbyLocation source={source} />
        {data.nearest.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={ShoppingBasket}
            title={t.dashboard.noFoodTitle}
            text={t.dashboard.noFoodText}
            action={
              <Link href="/donations" className={button("primary", "md")}>
                {t.dashboard.browseFood}
              </Link>
            }
          />
        ) : (
          <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="h-80 overflow-hidden rounded-[20px] shadow-card lg:sticky lg:top-28 lg:h-120">
              <DonationsMapLazy markers={markers} user={location} fitAll />
            </div>
            <div className="flex flex-col gap-4">
              {data.nearest.map((d) => (
                <DonationCard key={d.id} donation={d} now={now} layout="row" />
              ))}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
