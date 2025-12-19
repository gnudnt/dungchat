-- AlterTable
ALTER TABLE "public"."users" ADD COLUMN     "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "fullName" VARCHAR(255),
ADD COLUMN     "lockUntil" TIMESTAMP(3);
