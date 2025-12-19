/*
  Warnings:

  - The `status` column on the `connection_requests` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "public"."connection_requests" DROP COLUMN "status",
ADD COLUMN     "status" "public"."ConnectionStatus" NOT NULL DEFAULT 'PENDING';
