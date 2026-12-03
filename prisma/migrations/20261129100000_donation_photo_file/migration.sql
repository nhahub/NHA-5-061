-- Donation photos are now uploaded files, not links.
-- imageFile = the stored file name in the uploads folder (served by /api/uploads/[file]).
-- The old imageUrl links are dropped (photos must be uploaded again as files).
ALTER TABLE "donations" ADD COLUMN "imageFile" TEXT;
ALTER TABLE "donations" DROP COLUMN "imageUrl";
