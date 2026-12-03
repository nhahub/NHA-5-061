// Creating notifications (server only). Each one saves its type, the values needed to
// write it in any language (params), an English copy (message) and a link.
// Pass `tx` to create it inside the same transaction as the change it's about.
import { db } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import en from "@/i18n/dictionaries/en";
import { createFormatter } from "@/i18n/format";
import { type NotificationParams, notificationText } from "@/i18n/notification-text";
import type { Prisma } from "@/generated/prisma/client";

/** Every kind of notification. Each has a text in dictionary.notifications.messages. */
type NotificationType =
  | "donation_nearby"
  | "reservation_created"
  | "reservation_confirmed"
  | "reservation_completed"
  | "reservation_cancelled"
  | "review_received"
  | "donation_removed"
  | "reservation_removed";

/** The database, or the transaction we are inside. */
type Client = Prisma.TransactionClient;

/** English formatter, for the English copy saved with each notification. */
const enFormat = createFormatter("en", en);

/** Turn a notification into the database row to save. */
function toRow(input: { userId: number; type: NotificationType; params: NotificationParams; link: string }) {
  return {
    userId: input.userId,
    type: input.type,
    link: input.link,
    params: JSON.stringify(input.params),
    message: notificationText(en, enFormat, input.type, input.params),
  };
}

/** Save one notification for one user. */
export async function notify(
  input: { userId: number; type: NotificationType; params: NotificationParams; link: string },
  client: Client = db,
) {
  return client.notification.create({ data: toRow(input) });
}

/** Receivers this close (in km) to a new donation get a notification. */
export const NEARBY_KM = 10;

/** Tell every active receiver within 10 km (by their saved location) about a new donation. */
export async function notifyNearbyReceivers(donation: {
  id: number;
  lat: number;
  lng: number;
  quantity: number;
  unit: string;
  foodType: string;
  donorName: string;
}): Promise<number> {
  // Cheap box filter in SQL first (1° latitude ≈ 111 km), exact distance in code after.
  const dLat = NEARBY_KM / 111;
  const dLng = NEARBY_KM / (111 * Math.cos((donation.lat * Math.PI) / 180));

  const candidates = await db.user.findMany({
    where: {
      role: "receiver",
      status: "active",
      lat: { gte: donation.lat - dLat, lte: donation.lat + dLat },
      lng: { gte: donation.lng - dLng, lte: donation.lng + dLng },
    },
    select: { id: true, lat: true, lng: true },
  });

  const nearby = candidates
    .map((u) => ({ id: u.id, km: distanceKm(donation.lat, donation.lng, u.lat!, u.lng!) }))
    .filter((u) => u.km <= NEARBY_KM);

  if (nearby.length === 0) return 0;

  await db.notification.createMany({
    data: nearby.map((u) =>
      toRow({
        userId: u.id,
        type: "donation_nearby",
        link: `/donations/${donation.id}`,
        params: {
          name: donation.donorName,
          qty: donation.quantity,
          unit: donation.unit,
          foodType: donation.foodType,
          km: Math.round(u.km * 10) / 10,
        },
      }),
    ),
  });
  return nearby.length;
}
