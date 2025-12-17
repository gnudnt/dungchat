/*
  Warnings:

  - The `status` column on the `connection_requests` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `avatar` on the `profiles` table. All the data in the column will be lost.
  - You are about to drop the column `role_name` on the `roles` table. All the data in the column will be lost.
  - You are about to drop the column `fullName` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `roles` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "public"."connection_requests" DROP CONSTRAINT "connection_requests_from_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."connection_requests" DROP CONSTRAINT "connection_requests_post_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."connection_requests" DROP CONSTRAINT "connection_requests_to_user_id_fkey";

-- DropIndex
DROP INDEX "public"."roles_role_name_key";

-- AlterTable
ALTER TABLE "public"."connection_requests" ALTER COLUMN "post_id" DROP NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" VARCHAR(255) NOT NULL DEFAULT 'pending';

-- AlterTable
ALTER TABLE "public"."profiles" DROP COLUMN "avatar",
ADD COLUMN     "avatarUrl" TEXT,
ALTER COLUMN "birthday" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."roles" DROP COLUMN "role_name",
ADD COLUMN     "name" "public"."RoleName" NOT NULL DEFAULT 'USER';

-- AlterTable
ALTER TABLE "public"."users" DROP COLUMN "fullName";

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "public"."roles"("name");

-- AddForeignKey
ALTER TABLE "public"."connection_requests" ADD CONSTRAINT "connection_requests_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "public"."community_posts"("post_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."connection_requests" ADD CONSTRAINT "connection_requests_from_user_id_fkey" FOREIGN KEY ("from_user_id") REFERENCES "public"."users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."connection_requests" ADD CONSTRAINT "connection_requests_to_user_id_fkey" FOREIGN KEY ("to_user_id") REFERENCES "public"."users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;
