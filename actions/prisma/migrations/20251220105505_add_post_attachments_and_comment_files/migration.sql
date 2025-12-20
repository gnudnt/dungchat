/*
  Warnings:

  - Added the required column `updated_at` to the `comments` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "comments" ADD COLUMN     "file_name" VARCHAR(255),
ADD COLUMN     "file_size" VARCHAR(50),
ADD COLUMN     "file_type" VARCHAR(50),
ADD COLUMN     "file_url" VARCHAR(500),
ADD COLUMN     "updated_at" TIMESTAMP NOT NULL;

-- CreateTable
CREATE TABLE "post_attachments" (
    "attachment_id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_url" VARCHAR(500) NOT NULL,
    "file_type" VARCHAR(50) NOT NULL,
    "file_size" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_attachments_pkey" PRIMARY KEY ("attachment_id")
);

-- AddForeignKey
ALTER TABLE "post_attachments" ADD CONSTRAINT "post_attachments_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "community_posts"("post_id") ON DELETE CASCADE ON UPDATE CASCADE;
