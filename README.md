# Food Rescue · إنقاذ الطعام

A website that connects people who have surplus food (restaurants, bakeries, shops, home cooks)
with people who need it (food banks, shelters, volunteers). Arabic and English, right-to-left
when in Arabic.

- **Donors** post food: what it is, how much, when it can be picked up, and where.
- **Receivers** find food near them, reserve it, and pick it up.
- **Admins** see platform numbers, and can suspend accounts or take down donations.

Every number on the site is counted from the database. Nothing is estimated or made up.

---

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install                 # install the packages
cp .env.example .env.local  # then fill in the values (see the comments in that file)
npx prisma migrate deploy   # create the database tables
npm run seed                # optional: demo accounts and donations
```

Then choose one:

| Command                          | What it is                                                                                    | When to use it          |
| -------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------- |
| `npm run dev`                    | Development mode. Updates by itself when you change a file, but slow to move between pages.   | While changing the code |
| `npm run build` then `npm start` | The real, fast version (what a live site runs). Run `npm run build` again after every change. | To use or test the site |

Open http://localhost:3000.

**Demo accounts** (after `npm run seed`, password `Password123` for all):
`admin@`, `kitchen@`, `bakery@`, `market@` (donors), `sara@`, `foodbank@`, `shelter@` (receivers),
all ending in `foodrescue.test`.

### Other commands

| Command                | What it does                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `npm run lint`         | Checks the code for mistakes (ESLint).                                             |
| `npm run format`       | Lays out every file the same way (Prettier). VS Code also does this when you save. |
| `npm run format:check` | Only checks the layout, changes nothing.                                           |

---

## Where things are

```
prisma/
  schema.prisma        The database tables: User, Donation, Reservation, Review, Notification,
                       EmailCode (email codes), RateLimitHit (too-many-tries protection)
  migrations/          Every change ever made to the tables, in order
  seed.ts              Demo data

src/
  proxy.ts             Runs before every page: language from the cookie, guests away from private pages

  app/
    [lang]/            Every page. [lang] is "en" or "ar" (the visitor never sees it in the address)
      (public)/        Pages with the top navbar + footer: home, browse, donation details, impact,
                       public profiles, login, register, forgot password
      (app)/           Logged-in pages with the green sidebar: dashboard, reservations,
                       notifications, profile, admin, add/edit donation, success, verify email
      layout.tsx       The <html> of every page (language, direction, fonts)
    api/               The API: every change (sign up, reserve, rate, ...) goes through here

  components/          Pieces used on many pages (cards, forms, maps, menus, buttons)
    ui/                Basic building blocks: button styles, tabs, confirm box, ...
    map/               The maps (Leaflet)
    nav/, shell/       Navbar, side menu and the logged-in app frame

  lib/                 The logic, on the server: database, login, rules, emails, numbers
  i18n/                Languages: dictionaries/en.ts and ar.ts hold EVERY text on the site
```

**A page** is a `page.tsx` file; its folder is its address
(`app/[lang]/(public)/donations/page.tsx` is `/donations`).
Folders in brackets like `(public)` are only for grouping and don't show in the address.

**An API route** is a `route.ts` file (`app/api/reservations/route.ts` is `/api/reservations`).
The comment at the top of each one says what it accepts and who may call it.

---

## How the main parts work

### Languages

- All texts live in `src/i18n/dictionaries/en.ts` and `ar.ts` (same keys in both).
  To change a text, change it there. Never write a text directly in a page.
- In a Server Component: `const { t, f } = await getI18n();`. In a Client Component: `const { t, f } = useI18n();`.
  `t` holds the texts (`t.nav.logIn`), `f` holds formatters for dates, numbers and quantities (`f.dateTime(date)`).
- The chosen language is saved in the `lang` cookie. `proxy.ts` reads it.

### Login

- Logging in puts a signed token in an httpOnly cookie for 7 days (`lib/session.ts`).
- Every request reads the user fresh from the database (`lib/auth.ts`), so a suspended user is
  blocked at once. Changing or resetting the password logs out every other device.
- New accounts must confirm their email with a 6-digit code before posting, reserving or rating
  (`lib/email-codes.ts`, sent by Gmail through `lib/mailer.ts`).

### A donation's life

`available` → (a receiver reserves) `reserved` → (the donor confirms, then marks it picked up) `completed`.

- A reservation can be cancelled; the food goes back to `available`.
- Food whose time has passed becomes `expired`.
- An admin can take it down (`removed`): hidden from everyone except the donor and admins.

The rules are in `lib/reservations.ts`. Each step notifies the other person (`lib/notifications.ts`).

### Errors

API routes throw `new ApiError(status, "code")` (`lib/api.ts`). The page shows the code's text from
`dictionaries/*.ts → errors`, so every error appears in the visitor's language.

### Photos

Uploaded photos are checked (real image type, at most 5 MB). Before saving, the location and phone
details stored inside the photo are removed, and big photos are shrunk to 1600px (`lib/uploads.ts`).
They are stored in `uploads/`, outside the public folder.

---

## Settings (`.env.local`, never committed)

| Name                     | What it is                                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`           | Path to the SQLite database file                                                                                     |
| `JWT_SECRET`             | Long random secret that signs login cookies and email codes                                                          |
| `SMTP_USER`, `SMTP_PASS` | Gmail address + App Password for sending emails. Empty in development: the email is printed in the terminal instead. |
