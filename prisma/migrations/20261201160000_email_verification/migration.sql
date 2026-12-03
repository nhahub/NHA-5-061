-- Email verification (6-digit codes), forgot password, and "log out everywhere".
-- Users get two columns (added in place, the table is not rebuilt):
--   emailVerifiedAt: when the email was confirmed (NULL = not verified yet)
--   sessionVersion:  goes up on password reset/change; older login tokens stop working
ALTER TABLE "users" ADD COLUMN "emailVerifiedAt" DATETIME;
ALTER TABLE "users" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;

-- Accounts that existed before email verification are treated as verified,
-- so nobody who already uses the app is suddenly blocked.
UPDATE "users" SET "emailVerifiedAt" = "createdAt" WHERE "emailVerifiedAt" IS NULL;

-- One-time codes. Only a keyed hash (HMAC-SHA256) of the code is stored.
CREATE TABLE "email_codes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL,
    "purpose" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "usedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "email_codes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "email_codes_userId_purpose_idx" ON "email_codes"("userId", "purpose");

-- Rate limiting: one row per counted request.
CREATE TABLE "rate_limit_hits" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "rate_limit_hits_key_createdAt_idx" ON "rate_limit_hits"("key", "createdAt");
