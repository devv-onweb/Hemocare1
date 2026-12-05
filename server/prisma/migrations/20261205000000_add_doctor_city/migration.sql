-- AlterTable: add city column to doctors if missing
ALTER TABLE "doctors" ADD COLUMN IF NOT EXISTS "city" TEXT DEFAULT 'Pune';
