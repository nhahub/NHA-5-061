// Demo data for local development. Run with: npm run seed
// Safe to run again: demo users are updated (not duplicated) and their donations are recreated.
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const PASSWORD = "Password123";
const HOUR = 3_600_000;

const demoUsers = [
  {
    name: "Admin",
    email: "admin@foodrescue.test",
    role: "admin",
    address: "Downtown, Cairo",
    lat: 30.0444,
    lng: 31.2357,
  },
  {
    name: "Nile Bakery",
    email: "bakery@foodrescue.test",
    role: "donor",
    phone: "01000000001",
    address: "26th of July St, Zamalek, Cairo",
    lat: 30.0626,
    lng: 31.2197,
  },
  {
    name: "Maadi Kitchen",
    email: "kitchen@foodrescue.test",
    role: "donor",
    phone: "01000000002",
    address: "Road 9, Maadi, Cairo",
    lat: 29.9602,
    lng: 31.2569,
  },
  {
    name: "Heliopolis Market",
    email: "market@foodrescue.test",
    role: "donor",
    phone: "01000000003",
    address: "Baghdad St, Heliopolis, Cairo",
    lat: 30.0911,
    lng: 31.3227,
  },
  {
    name: "Hope Food Bank",
    email: "foodbank@foodrescue.test",
    role: "receiver",
    phone: "01100000001",
    address: "Abbas El Akkad St, Nasr City, Cairo",
    lat: 30.0561,
    lng: 31.3301,
  },
  {
    name: "Dokki Shelter",
    email: "shelter@foodrescue.test",
    role: "receiver",
    phone: "01100000002",
    address: "Tahrir St, Dokki, Giza",
    lat: 30.0384,
    lng: 31.2109,
  },
  {
    name: "Sara Volunteer",
    email: "sara@foodrescue.test",
    role: "receiver",
    phone: "01100000003",
    address: "Garden City, Cairo",
    lat: 30.0365,
    lng: 31.2314,
  },
] as const;

type DonorEmail = "bakery@foodrescue.test" | "kitchen@foodrescue.test" | "market@foodrescue.test";

// Times are hours from now: pickup window [start, end] and expiry.
const demoDonations: {
  donor: DonorEmail;
  foodType: string;
  description: string;
  quantity: number;
  unit: string;
  pickup: [number, number];
  expiresIn: number;
  notes?: string;
}[] = [
  {
    donor: "bakery@foodrescue.test",
    foodType: "bakery",
    description: "Fresh baladi bread and croissants from today's batch.",
    quantity: 40,
    unit: "pieces",
    pickup: [1, 4],
    expiresIn: 20,
    notes: "Ask for Mohamed at the counter.",
  },
  {
    donor: "bakery@foodrescue.test",
    foodType: "bakery",
    description: "Assorted cakes and pastries, unsold but fresh.",
    quantity: 3,
    unit: "boxes",
    pickup: [2, 5],
    expiresIn: 30,
  },
  {
    donor: "bakery@foodrescue.test",
    foodType: "dairy",
    description: "Sealed yogurt cups, best before tomorrow.",
    quantity: 24,
    unit: "pieces",
    pickup: [0.5, 2.5],
    expiresIn: 3,
    notes: "Keep refrigerated.",
  },
  {
    donor: "kitchen@foodrescue.test",
    foodType: "cooked_meals",
    description: "Koshari meals, packed in individual boxes.",
    quantity: 25,
    unit: "meals",
    pickup: [1, 3],
    expiresIn: 6,
    notes: "Bring a cooler bag if possible.",
  },
  {
    donor: "kitchen@foodrescue.test",
    foodType: "cooked_meals",
    description: "Rice with chicken and vegetables.",
    quantity: 15,
    unit: "portions",
    pickup: [3, 6],
    expiresIn: 10,
  },
  {
    donor: "kitchen@foodrescue.test",
    foodType: "fruits_vegetables",
    description: "Tomatoes, cucumbers and peppers, slightly imperfect.",
    quantity: 12,
    unit: "kg",
    pickup: [4, 8],
    expiresIn: 48,
  },
  {
    donor: "market@foodrescue.test",
    foodType: "canned_goods",
    description: "Canned beans and tuna close to their best-before date.",
    quantity: 6,
    unit: "boxes",
    pickup: [24, 30],
    expiresIn: 24 * 14,
  },
  {
    donor: "market@foodrescue.test",
    foodType: "dry_goods",
    description: "Rice and pasta bags with damaged packaging (contents fine).",
    quantity: 20,
    unit: "kg",
    pickup: [5, 9],
    expiresIn: 24 * 30,
  },
];

async function main() {
  const { db } = await import("../src/lib/db");
  const { hashPassword } = await import("../src/lib/password");

  const passwordHash = await hashPassword(PASSWORD);
  const ids = new Map<string, number>();

  for (const u of demoUsers) {
    // demo accounts are ready to use: email already confirmed
    const data = { ...u, passwordHash, status: "active" as const, emailVerifiedAt: new Date() };
    const user = await db.user.upsert({ where: { email: u.email }, update: data, create: data });
    ids.set(u.email, user.id);
  }

  // Recreate the demo donors' donations (their reservations are removed with them).
  const donorIds = [...ids.entries()]
    .filter(([email]) => demoUsers.find((u) => u.email === email)?.role === "donor")
    .map(([, id]) => id);
  // Their uploaded photo files go too (same folder as src/lib/uploads.ts).
  const oldPhotos = await db.donation.findMany({
    where: { donorId: { in: donorIds }, imageFile: { not: null } },
    select: { imageFile: true },
  });
  const { rm } = await import("node:fs/promises");
  const path = await import("node:path");
  const photoDir = path.join(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads"), "donations");
  for (const p of oldPhotos) await rm(path.join(photoDir, p.imageFile!), { force: true });
  await db.donation.deleteMany({ where: { donorId: { in: donorIds } } });

  const now = Date.now();
  for (const d of demoDonations) {
    const donor = demoUsers.find((u) => u.email === d.donor)!;
    await db.donation.create({
      data: {
        donorId: ids.get(d.donor)!,
        foodType: d.foodType,
        description: d.description,
        quantity: d.quantity,
        unit: d.unit,
        imageFile: null, // demo donations have no photo (a placeholder per food type is shown)
        notes: d.notes ?? null,
        pickupStart: new Date(now + d.pickup[0] * HOUR),
        pickupEnd: new Date(now + d.pickup[1] * HOUR),
        expiryTime: new Date(now + d.expiresIn * HOUR),
        address: donor.address,
        lat: donor.lat,
        lng: donor.lng,
        status: "available",
      },
    });
  }

  console.log(`\nSeeded ${demoUsers.length} users and ${demoDonations.length} donations.\n`);
  console.log(`All demo accounts use the password: ${PASSWORD}\n`);
  console.table(demoUsers.map((u) => ({ role: u.role, name: u.name, email: u.email, area: u.address })));

  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
